import os
import json
import asyncio
import logging
from playwright.async_api import async_playwright
from datetime import datetime
from models.models import db, WebsiteConfig, CaptchaQueue, AutomationQueue, Application, AutomationLog

logger = logging.getLogger(__name__)
logger.info(">>> AUTOMATION ENGINE MODULE RELOADED <<<")

class AutomationEngine:
    def __init__(self):
        self.cookies_dir = os.path.join(os.path.dirname(__file__), '..', 'cookies')
        self.screenshots_dir = os.path.join(os.path.dirname(__file__), '..', 'screenshots')
        os.makedirs(self.cookies_dir, exist_ok=True)
        os.makedirs(self.screenshots_dir, exist_ok=True)

    async def process_queue_item(self, queue_id):
        """Processes a single item from the automation queue."""
        from app import create_app
        app = create_app(start_background_jobs=False)
        
        with app.app_context():
            queue_item = AutomationQueue.query.get(queue_id)
            if not queue_item:
                return
            
            application = Application.query.get(queue_item.application_id)
            if not application:
                queue_item.status = 'failed'
                queue_item.error_message = 'Application record not found'
                db.session.commit()
                return

            website = WebsiteConfig.query.get(application.website_id)
            if not website or not website.active_status:
                queue_item.status = 'failed'
                queue_item.error_message = 'Website config not found or inactive'
                db.session.commit()
                return
            
            queue_item.status = 'processing'
            db.session.commit()
            
            try:
                result = await self._run_automation_logic(website, application, queue_item)
                
                if result['status'] == 'SUCCESS':
                    application.status = result['result']
                    application.last_checked = datetime.utcnow()
                    queue_item.status = 'completed'
                    db.session.add(AutomationLog(
                        application_id=application.id,
                        action="STATUS_CHECK",
                        details=result['result'],
                        status="success"
                    ))
                else:
                    queue_item.status = 'failed'
                    queue_item.retry_count += 1
                    queue_item.error_message = result.get('error', 'Unknown error')
                
                db.session.commit()
            except Exception as e:
                logger.error(f"Error processing queue item {queue_id}: {e}")
                queue_item.status = 'failed'
                queue_item.error_message = str(e)
                db.session.commit()

    def _get_selector(self, selector):
        """Zero-tolerance selector processing to force XPath detection."""
        if not selector: return None
        selector = str(selector).strip()
        
        # If it contains a / and doesn't have a prefix, it's definitely an XPath
        if ('/' in selector) and not selector.startswith('xpath=') and not selector.startswith('css='):
            processed = f"xpath={selector}"
            logger.info(f"[SELECTOR_FORCE] Applied XPath prefix: {processed}")
            return processed
            
        return selector

    async def _run_automation_logic(self, config, application, queue_item):
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True, args=['--no-sandbox'])
            
            cookie_path = os.path.join(self.cookies_dir, f"{config.name}.json")
            context = await browser.new_context(
                storage_state=cookie_path if os.path.exists(cookie_path) else None,
                viewport={'width': 1280, 'height': 720},
                user_agent='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            )
            
            page = await context.new_page()
            page.set_default_timeout(30000)
            
            try:
                logger.info(f"Navigating to {config.url} for app {application.application_number}")
                await page.goto(config.url, wait_until="domcontentloaded")
                
                xpath_map = config.xpath_config
                
                # 1. Map data to the user's specific config keys
                input_data = {}
                # Map common aliases for application number
                for key in ['id', 'ack', 'application_id', 'appNo', 'number', 'application_number']:
                    if key in xpath_map.get('fields', {}):
                        input_data[key] = application.application_number
                
                # Map DOB and Phone
                if 'dob' in xpath_map.get('fields', {}):
                    input_data['dob'] = application.dob
                if 'phone' in xpath_map.get('fields', {}):
                    input_data['phone'] = application.phone
                
                # 2. Fill the form fields
                for field_key, selector in xpath_map.get('fields', {}).items():
                    # Special case: skip captcha input here, it's handled in the captcha loop
                    if field_key.lower() in ['ci', 'captcha', 'verification_code']:
                        continue
                        
                    if field_key in input_data and input_data[field_key]:
                        val = input_data[field_key]
                        clean_selector = self._get_selector(selector)
                        logger.info(f"[AUTOMATION] Filling field '{field_key}' with '{val}'")
                        try:
                            await page.wait_for_selector(clean_selector, state="visible", timeout=10000)
                            await page.fill(clean_selector, str(val))
                        except Exception as e:
                            logger.error(f"[AUTOMATION] Failed to fill {field_key}: {e}")
                
                # 3. Captcha Loop
                if config.captcha_enabled and xpath_map.get('captcha_image'):
                    captcha_selector = self._get_selector(xpath_map['captcha_image'])
                    
                    # Look for captcha input in multiple common places
                    captcha_input_raw = (
                        xpath_map.get('fields', {}).get('ci') or 
                        xpath_map.get('fields', {}).get('captcha') or
                        xpath_map.get('fields', {}).get('verification_code')
                    )
                    captcha_input_selector = self._get_selector(captcha_input_raw)
                    
                    # Give it a moment to render
                    await asyncio.sleep(3)
                    
                    if await page.query_selector(captcha_selector) and captcha_input_selector:
                        logger.info(f"[AUTOMATION] Captcha detected for {config.name}")
                        
                        screenshot_name = f"captcha_{queue_item.id}_{int(datetime.now().timestamp())}.png"
                        screenshot_path = os.path.join(self.screenshots_dir, screenshot_name)
                        captcha_el = await page.query_selector(captcha_selector)
                        await captcha_el.screenshot(path=screenshot_path)
                        
                        # Create Captcha Queue record with relative URL
                        new_captcha = CaptchaQueue(
                            automation_id=queue_item.id,
                            website_id=config.id,
                            screenshot_path=f"screenshots/{screenshot_name}",
                            status='pending'
                        )
                        db.session.add(new_captcha)
                        db.session.commit()
                        
                        # Wait for admin to solve (max 5 minutes)
                        solved_text = None
                        start_wait = datetime.utcnow()
                        while (datetime.utcnow() - start_wait).total_seconds() < 300:
                            db.session.expire(new_captcha)
                            captcha_record = CaptchaQueue.query.get(new_captcha.id)
                            if captcha_record.status == 'solved':
                                solved_text = captcha_record.solved_text
                                break
                            await asyncio.sleep(5)
                        
                        if solved_text:
                            logger.info(f"Captcha solved by admin: {solved_text}")
                            await page.fill(captcha_input_selector, solved_text)
                        else:
                            return {"status": "FAILURE", "error": "Captcha timeout"}
                    else:
                        logger.warning("[AUTOMATION] Captcha enabled but selector or input field not found.")

                # Submit
                submit_selector = self._get_selector(xpath_map.get('buttons', {}).get('submit'))
                if submit_selector:
                    await page.click(submit_selector)
                
                # Extraction
                result_selector_raw = config.result_selector or xpath_map.get('result_selector')
                if result_selector_raw:
                    result_selector = self._get_selector(result_selector_raw)
                    await page.wait_for_selector(result_selector, timeout=15000)
                    result_text = await page.inner_text(result_selector)
                    return {"status": "SUCCESS", "result": result_text}
                
                return {"status": "SUCCESS", "result": "Completed"}

            except Exception as e:
                error_msg = f"Automation Error: {str(e)}"
                logger.error(error_msg)
                # Create a persistent log entry
                log = AutomationLog(
                    application_id=application.id,
                    action="FAILURE",
                    details=error_msg,
                    status="failure"
                )
                db.session.add(log)
                db.session.commit()
                return {"status": "FAILURE", "error": str(e)}
            finally:
                await browser.close()

automation_engine = AutomationEngine()

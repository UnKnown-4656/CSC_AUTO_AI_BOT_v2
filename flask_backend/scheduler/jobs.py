import asyncio
import logging
from datetime import datetime

from apscheduler.schedulers.background import BackgroundScheduler

from models.models import Application, AutomationQueue, db

logger = logging.getLogger(__name__)
_scheduler = None


def process_automation_queue(app):
    """Process pending queue items sequentially to keep memory usage predictable."""
    from playwright_engine.services.automation_service import automation_engine

    with app.app_context():
        pending_items = (
            AutomationQueue.query.filter(
                AutomationQueue.status == "pending",
                AutomationQueue.retry_count < 3,
            )
            .order_by(AutomationQueue.priority.desc(), AutomationQueue.created_at.asc())
            .limit(10)
            .all()
        )

        if not pending_items:
            return

        logger.info("[Scheduler] Processing %s automation tasks", len(pending_items))
        for item in pending_items:
            loop = asyncio.new_event_loop()
            try:
                asyncio.set_event_loop(loop)
                loop.run_until_complete(automation_engine.process_queue_item(item.id))
            except Exception as e:
                logger.error("[Scheduler] Error processing queue item %s: %s", item.id, e, exc_info=True)
                item.status = "failed"
                item.retry_count += 1
                item.error_message = str(e)
                db.session.commit()
            finally:
                loop.close()


def add_daily_tasks(app):
    """Add active applications to the queue for routine status checks."""
    with app.app_context():
        apps = Application.query.filter(~Application.status.contains("Delivered")).all()
        queued = 0
        for app_record in apps:
            exists = AutomationQueue.query.filter_by(
                application_id=app_record.id,
                status="pending",
            ).first()

            if not exists:
                db.session.add(AutomationQueue(application_id=app_record.id))
                queued += 1

        db.session.commit()
        logger.info(
            "[Scheduler] Daily check at %s: queued %s of %s applications",
            datetime.utcnow().isoformat(),
            queued,
            len(apps),
        )


def start_scheduler(app):
    global _scheduler
    if _scheduler and _scheduler.running:
        logger.info("[Scheduler] Already running")
        return _scheduler

    scheduler = BackgroundScheduler()
    scheduler.add_job(
        func=add_daily_tasks,
        trigger="cron",
        hour="9,18",
        args=[app],
        id="daily_application_checks",
        replace_existing=True,
    )
    scheduler.add_job(
        func=process_automation_queue,
        trigger="interval",
        minutes=5,
        args=[app],
        id="automation_queue_worker",
        replace_existing=True,
    )
    scheduler.start()
    _scheduler = scheduler
    logger.info("[Scheduler] Multi-stage scheduler started")
    return scheduler

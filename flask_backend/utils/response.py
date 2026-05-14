from flask import jsonify

def api_response(success=True, message="", data=None, error=None, status_code=200):
    """
    Standard API response format:
    {
        "success": true/false,
        "message": "human readable message",
        "data": {},
        "error": null
    }
    """
    response = {
        "success": success,
        "message": message,
        "data": data if data is not None else {},
        "error": error
    }
    return jsonify(response), status_code

def api_error(message="An error occurred", error=None, status_code=500):
    return api_response(success=False, message=message, error=error, status_code=status_code)

def api_success(message="Success", data=None, status_code=200):
    return api_response(success=True, message=message, data=data, status_code=status_code)

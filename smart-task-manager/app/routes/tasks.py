from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from app import db, socketio
from app.models import Task
from flask_socketio import emit

tasks = Blueprint("tasks", __name__)


def emit_task_update(event, data):
    """Broadcast a task event to all connected clients."""
    socketio.emit(event, data, namespace="/ws")


@tasks.route("/", methods=["GET"])
@login_required
def get_tasks():
    status = request.args.get("status")
    priority = request.args.get("priority")

    query = Task.query.filter_by(user_id=current_user.id)
    if status:
        query = query.filter_by(status=status)
    if priority:
        query = query.filter_by(priority=priority)

    all_tasks = query.order_by(Task.created_at.desc()).all()
    return jsonify({"success": True, "tasks": [t.to_dict() for t in all_tasks]}), 200


@tasks.route("/", methods=["POST"])
@login_required
def add_task():
    data = request.get_json()

    if not data or not data.get("title"):
        return jsonify({"success": False, "message": "Title is required."}), 400

    priority = data.get("priority", "medium")
    status = data.get("status", "pending")

    if priority not in Task.PRIORITY_CHOICES:
        return jsonify({"success": False, "message": f"Priority must be one of {Task.PRIORITY_CHOICES}"}), 400
    if status not in Task.STATUS_CHOICES:
        return jsonify({"success": False, "message": f"Status must be one of {Task.STATUS_CHOICES}"}), 400

    task = Task(
        title=data.get("title").strip(),
        description=data.get("description", "").strip(),
        priority=priority,
        status=status,
        user_id=current_user.id
    )
    db.session.add(task)
    db.session.commit()

    task_data = task.to_dict()
    emit_task_update("task_added", task_data)

    return jsonify({"success": True, "message": "Task created.", "task": task_data}), 201


@tasks.route("/<int:task_id>", methods=["GET"])
@login_required
def get_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=current_user.id).first()
    if not task:
        return jsonify({"success": False, "message": "Task not found."}), 404
    return jsonify({"success": True, "task": task.to_dict()}), 200


@tasks.route("/<int:task_id>", methods=["PUT"])
@login_required
def update_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=current_user.id).first()
    if not task:
        return jsonify({"success": False, "message": "Task not found."}), 404

    data = request.get_json()
    if not data:
        return jsonify({"success": False, "message": "No data provided."}), 400

    if "title" in data:
        task.title = data["title"].strip()
    if "description" in data:
        task.description = data["description"].strip()
    if "priority" in data:
        if data["priority"] not in Task.PRIORITY_CHOICES:
            return jsonify({"success": False, "message": f"Priority must be one of {Task.PRIORITY_CHOICES}"}), 400
        task.priority = data["priority"]
    if "status" in data:
        if data["status"] not in Task.STATUS_CHOICES:
            return jsonify({"success": False, "message": f"Status must be one of {Task.STATUS_CHOICES}"}), 400
        task.status = data["status"]

    from datetime import datetime, timezone
    task.updated_at = datetime.now(timezone.utc)

    db.session.commit()

    task_data = task.to_dict()
    emit_task_update("task_updated", task_data)

    return jsonify({"success": True, "message": "Task updated.", "task": task_data}), 200


@tasks.route("/<int:task_id>", methods=["DELETE"])
@login_required
def delete_task(task_id):
    task = Task.query.filter_by(id=task_id, user_id=current_user.id).first()
    if not task:
        return jsonify({"success": False, "message": "Task not found."}), 404

    task_data = task.to_dict()
    db.session.delete(task)
    db.session.commit()

    emit_task_update("task_deleted", {"id": task_id})

    return jsonify({"success": True, "message": "Task deleted.", "task": task_data}), 200


# --- WebSocket Events ---

@socketio.on("connect", namespace="/ws")
def ws_connect():
    emit("connected", {"message": "WebSocket connected."})


@socketio.on("disconnect", namespace="/ws")
def ws_disconnect():
    pass


@socketio.on("ping", namespace="/ws")
def ws_ping(data):
    emit("pong", {"message": "pong", "data": data})

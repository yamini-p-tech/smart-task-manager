from flask import Blueprint, jsonify
from flask_login import login_required, current_user
from app.models import Task
import pandas as pd
import numpy as np

analytics = Blueprint("analytics", __name__)


@analytics.route("/", methods=["GET"])
@login_required
def get_analytics():
    tasks = Task.query.filter_by(user_id=current_user.id).all()

    if not tasks:
        return jsonify({
            "success": True,
            "analytics": {
                "total_tasks": 0,
                "completed_tasks": 0,
                "pending_tasks": 0,
                "in_progress_tasks": 0,
                "completion_percentage": 0.0,
                "priority_breakdown": {"low": 0, "medium": 0, "high": 0},
                "avg_tasks_per_day": 0.0,
                "status_distribution": []
            }
        })

    # Build DataFrame
    records = [t.to_dict() for t in tasks]
    df = pd.DataFrame(records)
    df["created_at"] = pd.to_datetime(df["created_at"])

    # Core stats using NumPy
    total = int(len(df))
    status_counts = df["status"].value_counts()

    completed = int(status_counts.get("completed", 0))
    pending = int(status_counts.get("pending", 0))
    in_progress = int(status_counts.get("in_progress", 0))

    completion_pct = float(np.round((completed / total) * 100, 2)) if total > 0 else 0.0

    # Priority breakdown
    priority_counts = df["priority"].value_counts()
    priority_breakdown = {
        "low": int(priority_counts.get("low", 0)),
        "medium": int(priority_counts.get("medium", 0)),
        "high": int(priority_counts.get("high", 0))
    }

    # Tasks per day (using pandas groupby)
    df["date"] = df["created_at"].dt.date
    daily_counts = df.groupby("date").size()
    avg_per_day = float(np.round(daily_counts.mean(), 2)) if len(daily_counts) > 0 else 0.0

    # Status distribution for charts
    status_distribution = [
        {"status": "Completed", "count": completed},
        {"status": "Pending", "count": pending},
        {"status": "In Progress", "count": in_progress}
    ]

    return jsonify({
        "success": True,
        "analytics": {
            "total_tasks": total,
            "completed_tasks": completed,
            "pending_tasks": pending,
            "in_progress_tasks": in_progress,
            "completion_percentage": completion_pct,
            "priority_breakdown": priority_breakdown,
            "avg_tasks_per_day": avg_per_day,
            "status_distribution": status_distribution
        }
    }), 200

from flask import Blueprint, request, jsonify, render_template, redirect, url_for, flash
from flask_login import login_user, logout_user, login_required, current_user
from app import db, bcrypt
from app.models import User

auth = Blueprint("auth", __name__)


@auth.route("/register", methods=["GET", "POST"])
def register():
    if current_user.is_authenticated:
        return redirect(url_for("main.index"))

    if request.method == "POST":
        data = request.get_json() if request.is_json else request.form

        username = data.get("username", "").strip()
        email = data.get("email", "").strip()
        password = data.get("password", "")

        if not username or not email or not password:
            msg = "All fields are required."
            if request.is_json:
                return jsonify({"success": False, "message": msg}), 400
            flash(msg, "danger")
            return render_template("register.html")

        if User.query.filter_by(username=username).first():
            msg = "Username already taken."
            if request.is_json:
                return jsonify({"success": False, "message": msg}), 400
            flash(msg, "danger")
            return render_template("register.html")

        if User.query.filter_by(email=email).first():
            msg = "Email already registered."
            if request.is_json:
                return jsonify({"success": False, "message": msg}), 400
            flash(msg, "danger")
            return render_template("register.html")

        password_hash = bcrypt.generate_password_hash(password).decode("utf-8")
        user = User(username=username, email=email, password_hash=password_hash)
        db.session.add(user)
        db.session.commit()

        login_user(user)

        if request.is_json:
            return jsonify({"success": True, "message": "Registered successfully.", "user": user.to_dict()}), 201

        flash("Account created! Welcome aboard.", "success")
        return redirect(url_for("main.index"))

    return render_template("register.html")


@auth.route("/login", methods=["GET", "POST"])
def login():
    if current_user.is_authenticated:
        return redirect(url_for("main.index"))

    if request.method == "POST":
        data = request.get_json() if request.is_json else request.form

        email = data.get("email", "").strip()
        password = data.get("password", "")

        user = User.query.filter_by(email=email).first()

        if user and bcrypt.check_password_hash(user.password_hash, password):
            login_user(user, remember=True)
            if request.is_json:
                return jsonify({"success": True, "message": "Logged in.", "user": user.to_dict()}), 200
            return redirect(url_for("main.index"))

        msg = "Invalid email or password."
        if request.is_json:
            return jsonify({"success": False, "message": msg}), 401
        flash(msg, "danger")

    return render_template("login.html")


@auth.route("/logout")
@login_required
def logout():
    logout_user()
    if request.is_json:
        return jsonify({"success": True, "message": "Logged out."}), 200
    flash("You have been logged out.", "info")
    return redirect(url_for("auth.login"))


@auth.route("/me")
@login_required
def me():
    return jsonify(current_user.to_dict()), 200

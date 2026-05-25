from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector

import os
from dotenv import load_dotenv
from werkzeug.utils import secure_filename

load_dotenv()

from datetime import date, datetime
import json

class CustomJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, (datetime, date)):
            return obj.isoformat()
        return super().default(obj)

app = Flask(__name__)
app.json_encoder = CustomJSONEncoder

def allowed_file(filename):
    return "." in filename and \
           filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS

# ---------- VALUE CLEANERS ----------
def clean_int(value):
    try:
        return int(value) if value not in [None, "", "null"] else None
    except:
        return None

def clean_float(value):
    try:
        return float(value) if value not in [None, "", "null"] else None
    except:
        return None

def clean_str(value):
    return value if value not in ["", None, "null"] else None

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}}, supports_credentials=True)

UPLOAD_FOLDER = "uploads"
ALLOWED_EXTENSIONS = {"pdf", "png", "jpg", "jpeg", "doc", "docx"}

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

os.makedirs(UPLOAD_FOLDER, exist_ok=True)  # ✅ ADD THIS

# ✅ Proper CORS configuration
CORS(app, resources={r"/*": {"origins": os.getenv("FRONTEND_URL", "http://localhost:5173")}})

# ---------- DATABASE ----------
def get_db():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD"),
        database=os.getenv("DB_NAME", "asset_portal_db")
    )

# ---------- LOGIN ----------
@app.route('/login', methods=['POST'])
def login():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    data = request.get_json()

    username = data.get('username')
    password = data.get('password')

    cursor.execute(
        "SELECT * FROM users WHERE username=%s AND password=%s",
        (username, password)
    )

    user = cursor.fetchone()

    cursor.close()
    db.close()

    if user:
        return jsonify({
            "message": "Login successful",
            "role": user["role"],
            "user_id": user["user_id"]
        })
    else:
        return jsonify({"message": "Invalid credentials"}), 401


# ---------- MASTER APIs ----------

@app.route('/master/sales-type')
def sales_type():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM sales_type")
    data = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(data)


@app.route('/master/asset-category')
def asset_category():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM asset_category")
    data = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(data)


@app.route('/master/unit-category')
def unit_category():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM category_units")
    data = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(data)


# 🔥 FILTERED ENTITY BY CATEGORY
@app.route('/master/entity/<int:category_id>')
def entity_by_category(category_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        "SELECT * FROM company_entity WHERE asset_category_id=%s",
        (category_id,)
    )
    data = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(data)


# 🔥 FILTERED CONSIGNER BY CATEGORY
@app.route('/master/consigner/<int:category_id>')
def consigner_by_category(category_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute(
        "SELECT * FROM consigner WHERE asset_category_id=%s",
        (category_id,)
    )
    data = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(data)


@app.route('/master/document-type')
def document_type():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM document_type")
    data = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(data)


@app.route('/master/transaction-type')
def transaction_type():
    db = get_db()
    cursor = db.cursor(dictionary=True)
    cursor.execute("SELECT * FROM transaction_type")
    data = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(data)


# ---------- CREATE ASSET FORM ----------
@app.route('/asset/create', methods=['POST'])
def create_asset():
    try:
        data = request.json   # ✅ MOVE HERE FIRST

        is_submit = data.get("trans_status_id") == 1
        
                # 🔥 VALIDATE ONLY IF SUBMIT
        if is_submit:

            required_fields = [
                "sales_type_id",
                "asset_category_id",
                "entity_id",
                "unit_category_id",
                "entity_name",
                "asset_location",
                "gross_value",
                "wdv",
                "cost_center",
                "sales_value",
                "consigner_id",
                "consigner_address",
                "consigner_location",
                "consigner_gstin",
                "consignee_name",
                "consignee_address",
                "consignee_location",
                "consignee_gstin",
                "ship_to_name",
                "ship_to_address",
                "ship_to_gstin",
                "document_type_id",
                "transaction_type_id",
                "tax_type"
            ]

            for field in required_fields:
                if not data.get(field):
                    return jsonify({
                        "error": f"{field} is required for submission"
                    }), 400

            # 🔥 Validate Items
            items = data.get("items", [])

            if len(items) == 0:
                return jsonify({"error": "At least one item required"}), 400

            for item in items:
                if not item.get("description"):
                    return jsonify({"error": "Item description required"}), 400
                if not item.get("uqc_id"):
                    return jsonify({"error": "Item UQC required"}), 400
                if not item.get("quantity"):
                    return jsonify({"error": "Item quantity required"}), 400
                if not item.get("rate"):
                    return jsonify({"error": "Item rate required"}), 400
                if not item.get("hsn_code"):
                    return jsonify({"error": "Item HSN required"}), 400
        
        db = get_db()
        cursor = db.cursor()
        
        created_by = data.get("created_by")

        if not created_by:
            return jsonify({"error": "created_by required"}), 400

        query = """
            INSERT INTO asset_form(
                sales_type_id,
                asset_category_id,
                entity_id,
                unit_category_id,
                entity_name,
                asset_location,
                gross_value,
                wdv,
                cost_center,
                sales_value,
                consigner_id,
                consigner_address,
                consigner_location,
                consigner_gstin,
                consignee_name,
                consignee_address,
                consignee_location,
                consignee_gstin,
                ship_to_name,
                ship_to_address,
                ship_to_gstin,
                document_type_id,
                transaction_type_id,
                tax_type,
                gst_type,
                consignee_cost_center,
                comments,
                trans_status_id,
                tax_invoice_no,
                tax_invoice_date
            )
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,
                    %s,%s,%s,%s,%s,%s,%s,%s,%s,%s,
                    %s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """

        values = (
            clean_int(data.get('sales_type_id')),
            clean_int(data.get('asset_category_id')),
            clean_int(data.get('entity_id')),
            clean_int(data.get('unit_category_id')),
            clean_str(data.get('entity_name')),
            clean_str(data.get('asset_location')),
            clean_float(data.get('gross_value')),
            clean_float(data.get('wdv')),
            clean_str(data.get('cost_center')),
            clean_float(data.get('sales_value')),
            clean_int(data.get('consigner_id')),
            clean_str(data.get('consigner_address')),
            clean_str(data.get('consigner_location')),
            clean_str(data.get('consigner_gstin')),
            clean_str(data.get('consignee_name')),
            clean_str(data.get('consignee_address')),
            clean_str(data.get('consignee_location')),
            clean_str(data.get('consignee_gstin')),
            clean_str(data.get('ship_to_name')),
            clean_str(data.get('ship_to_address')),
            clean_str(data.get('ship_to_gstin')),
            clean_int(data.get('document_type_id')),
            clean_int(data.get('transaction_type_id')),
            clean_str(data.get('tax_type')),
            clean_str(data.get('gst_type')) if data.get('gst_type') else None,
            clean_str(data.get('consignee_cost_center')),
            clean_str(data.get('comments')),
            clean_int(data.get('trans_status_id')),
            clean_str(data.get('tax_invoice_no')) if data.get('tax_invoice_no') else None,
            clean_str(data.get('tax_invoice_date')) if data.get('tax_invoice_date') else None
        )

        cursor.execute(query, values)
        #db.commit()
        
        asset_id = cursor.lastrowid
        # 🔥 Insert into status history (Created)
        comment_text = data.get("comments") or None
        cursor.execute("""
            INSERT INTO asset_status_history
            (asset_id, old_status_id, new_status_id, changed_by, changed_at, comment)
            VALUES (%s, NULL, %s, %s, NOW(), %s)
        """, (
            asset_id,
            clean_int(data.get("trans_status_id")),
            data.get("created_by"),
            comment_text
        ))
        items = data.get("items", [])

        for item in items:
            cursor.execute("""
                INSERT INTO asset_item_details
                (asset_id, description, uqc_id, quantity, rate, amount, hsn_code,
                gst_rate, item_rate, taxable_value, gst_amount, total_amount)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """, (
                asset_id,
                clean_str(item.get("description")),
                clean_int(item.get("uqc_id")),
                clean_float(item.get("quantity")),
                clean_float(item.get("rate")),
                clean_float(item.get("amount")),
                clean_str(item.get("hsn_code")),
                
                # 🔥 IMPORTANT: allow NULL initially
                clean_float(item.get("gst_rate")) if item.get("gst_rate") else None,
                clean_float(item.get("item_rate")) if item.get("item_rate") else None,
                clean_float(item.get("taxable_value")) if item.get("taxable_value") else None,
                clean_float(item.get("gst_amount")) if item.get("gst_amount") else None,
                clean_float(item.get("total_amount")) if item.get("total_amount") else None
            ))
        
        db.commit() 

        return jsonify({
            "message": "Asset form saved successfully",
            "asset_id": asset_id
        }), 201

    except Exception as e:
        print("🔥 ERROR:", e)
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals() and cursor:
            cursor.close()
        if 'db' in locals() and db:
            db.close()


# ✅ CHANGE 1: Added a.taxation_saved to the SELECT so frontend receives it
@app.route('/asset/list', methods=['GET'])
def get_assets():
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        query = """
        SELECT 
            a.id,
            IFNULL(a.entity_name, '') AS entity_name,
            IFNULL(a.asset_location, '') AS asset_location,
            a.trans_status_id,
            a.validated,
            a.taxation_saved,
            a.gross_value,
            a.wdv,
            a.sales_value,
            a.tax_invoice_no,
            a.tax_invoice_date,
            s.trans_status_name AS pending_with,
            st.sales_type_name
        FROM asset_form a
        LEFT JOIN tbl_trans_status s 
            ON a.trans_status_id = s.trans_status_id
        LEFT JOIN sales_type st
            ON a.sales_type_id = st.id
        ORDER BY a.id DESC
        """

        cursor.execute(query)
        data = cursor.fetchall()

        return jsonify(data)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        db.close()

# NOTE: /asset/<int:asset_id> uses SELECT * so taxation_saved is already returned automatically. No change needed.
@app.route('/asset/<int:asset_id>', methods=['GET'])
def get_single_asset(asset_id):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        # Get asset
        cursor.execute(
            "SELECT * FROM asset_form WHERE id=%s",
            (asset_id,)
        )
        asset = cursor.fetchone()

        # Get items
        cursor.execute("""
            SELECT 
                i.id,
                i.description,
                i.uqc_id,
                i.quantity,
                i.rate,
                i.amount,
                i.hsn_code,
                i.gst_rate,
                i.item_rate,
                i.taxable_value,
                i.gst_amount,
                i.total_amount,
                u.uqc_code
            FROM asset_item_details i
            LEFT JOIN tbl_uqc_master u ON i.uqc_id = u.id
            WHERE i.asset_id=%s
        """, (asset_id,))

        items = cursor.fetchall()

        asset["items"] = items
        
        # 🔥 ADD THIS BLOCK HERE
        cursor.execute("""
            SELECT gst_type, gst_rate, gst_amount
            FROM asset_item_gst
            WHERE asset_id=%s
        """, (asset_id,))

        gst_data = cursor.fetchall()

        asset["gst_summary"] = gst_data

        return jsonify(asset)

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        db.close()

# ✅ CHANGE 2: When role == "taxation", also set taxation_saved=1 in the UPDATE query
@app.route('/asset/update/<int:asset_id>', methods=['PUT'])
def update_asset(asset_id):
    data = request.json
    print("🔥 UPDATE DATA:", data)
    try:
        db = get_db()
        cursor = db.cursor()

        data = request.json
        role = data.get("role")
        
        # 🔥 Get old status before updating
        cursor.execute(
            "SELECT trans_status_id FROM asset_form WHERE id=%s",
            (asset_id,)
        )
        old_status_row = cursor.fetchone()

        if not old_status_row:
            return jsonify({"error": "Asset not found"}), 404

        old_status_id = old_status_row[0]
        
        # 🔒 Only taxation module can update tax fields
        if role != "taxation":
            # Do NOT overwrite existing GST fields
            cursor.execute(
                "SELECT gst_type, tax_invoice_no, tax_invoice_date FROM asset_form WHERE id=%s",
                (asset_id,)
            )
            existing = cursor.fetchone()

            data["gst_type"] = existing[0]
            data["tax_invoice_no"] = existing[1]
            data["tax_invoice_date"] = existing[2]

        # ✅ CHANGE 2: Two separate queries — taxation role also sets taxation_saved=1
        if role == "taxation":
            query = """
            UPDATE asset_form SET
                sales_type_id=%s,
                asset_category_id=%s,
                entity_id=%s,
                unit_category_id=%s,
                entity_name=%s,
                asset_location=%s,
                gross_value=%s,
                wdv=%s,
                cost_center=%s,
                sales_value=%s,
                consigner_id=%s,
                consigner_address=%s,
                consigner_location=%s,
                consigner_gstin=%s,
                consignee_name=%s,
                consignee_address=%s,
                consignee_location=%s,
                consignee_gstin=%s,
                ship_to_name=%s,
                ship_to_address=%s,
                ship_to_gstin=%s,
                document_type_id=%s,
                transaction_type_id=%s,
                tax_type=%s,
                gst_type=%s,
                tax_invoice_no=%s,
                tax_invoice_date=%s,
                comments=%s,
                trans_status_id=%s,
                taxation_saved=1
            WHERE id=%s
            """
        else:
            query = """
            UPDATE asset_form SET
                sales_type_id=%s,
                asset_category_id=%s,
                entity_id=%s,
                unit_category_id=%s,
                entity_name=%s,
                asset_location=%s,
                gross_value=%s,
                wdv=%s,
                cost_center=%s,
                sales_value=%s,
                consigner_id=%s,
                consigner_address=%s,
                consigner_location=%s,
                consigner_gstin=%s,
                consignee_name=%s,
                consignee_address=%s,
                consignee_location=%s,
                consignee_gstin=%s,
                ship_to_name=%s,
                ship_to_address=%s,
                ship_to_gstin=%s,
                document_type_id=%s,
                transaction_type_id=%s,
                tax_type=%s,
                gst_type=%s,
                tax_invoice_no=%s,
                tax_invoice_date=%s,
                comments=%s,
                trans_status_id=%s
            WHERE id=%s
            """

        # Values tuple is identical for both branches
        values = (
            clean_int(data.get('sales_type_id')),
            clean_int(data.get('asset_category_id')),
            clean_int(data.get('entity_id')),
            clean_int(data.get('unit_category_id')),
            clean_str(data.get('entity_name')),
            clean_str(data.get('asset_location')),
            clean_float(data.get('gross_value')),
            clean_float(data.get('wdv')),
            clean_str(data.get('cost_center')),
            clean_float(data.get('sales_value')),
            clean_int(data.get('consigner_id')),
            clean_str(data.get('consigner_address')),
            clean_str(data.get('consigner_location')),
            clean_str(data.get('consigner_gstin')),
            clean_str(data.get('consignee_name')),
            clean_str(data.get('consignee_address')),
            clean_str(data.get('consignee_location')),
            clean_str(data.get('consignee_gstin')),
            clean_str(data.get('ship_to_name')),
            clean_str(data.get('ship_to_address')),
            clean_str(data.get('ship_to_gstin')),
            clean_int(data.get('document_type_id')),
            clean_int(data.get('transaction_type_id')),
            clean_str(data.get('tax_type')),
            clean_str(data.get('gst_type')),
            clean_str(data.get('tax_invoice_no')),
            clean_str(data.get('tax_invoice_date')),
            clean_str(data.get('comments')),
            clean_int(data.get('trans_status_id')),
            asset_id
        )

        cursor.execute(query, values)
        
        # 🔥 Insert history entry for save/update
        comment_text = data.get("comments") or None
        cursor.execute("""
            INSERT INTO asset_status_history
            (asset_id, old_status_id, new_status_id, changed_by, changed_at, comment)
            VALUES (%s, %s, %s, %s, NOW(), %s)
        """, (
            asset_id,
            old_status_id,
            clean_int(data.get("trans_status_id")),
            data.get("updated_by"),
            comment_text
        ))
        
        # 🔥 DELETE OLD ITEMS
        cursor.execute("DELETE FROM asset_item_details WHERE asset_id=%s", (asset_id,))

        # 🔥 INSERT UPDATED ITEMS
        items = data.get("items", [])

        for item in items:
            cursor.execute("""
            INSERT INTO asset_item_details
            (asset_id, description, uqc_id, quantity, rate, amount, hsn_code,
            gst_rate, item_rate, taxable_value, gst_amount, total_amount)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            """, (
            asset_id,
            clean_str(item.get("description")),
            item.get("uqc_id"),
            clean_float(item.get("quantity")),
            clean_float(item.get("rate")),
            clean_float(item.get("amount")),
            clean_str(item.get("hsn_code")),
            clean_float(item.get("gst_rate")),
            clean_float(item.get("item_rate")),
            clean_float(item.get("taxable_value")),
            clean_float(item.get("gst_amount")),
            clean_float(item.get("total_amount"))
            ))

        # 🔥 ================= GST LOGIC START =================

        # Delete old GST summary
        cursor.execute("DELETE FROM asset_item_gst WHERE asset_id=%s", (asset_id,))

        gst_summary = {}
        gst_type = data.get("gst_type") or None

        for item in items:

            gst_rate = float(item.get("gst_rate") or 0)
            gst_amount = float(item.get("gst_amount") or 0)

            if gst_rate == 0:
                continue

            if gst_type == "IGST":

                key = ("IGST", gst_rate)
                gst_summary[key] = gst_summary.get(key, 0) + gst_amount

            elif gst_type == "CGST_SGST":

                half_rate = gst_rate / 2
                half_amount = gst_amount / 2

                key1 = ("CGST", half_rate)
                key2 = ("SGST", half_rate)

                gst_summary[key1] = gst_summary.get(key1, 0) + half_amount
                gst_summary[key2] = gst_summary.get(key2, 0) + half_amount

        # Insert GST summary
        for (g_type, g_rate), g_amount in gst_summary.items():

            cursor.execute("""
            INSERT INTO asset_item_gst
            (asset_id, gst_type, gst_rate, gst_amount)
            VALUES (%s,%s,%s,%s)
            """, (
                asset_id,
                g_type,
                g_rate,
                g_amount
            ))

        # 🔥 ================= GST LOGIC END =================

        db.commit()

        return jsonify({"message": "Asset updated successfully"})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals() and cursor:
            cursor.close()
        if 'db' in locals() and db:
            db.close()

@app.route('/asset/delete/<int:id>', methods=['DELETE'])
def delete_asset(id):
    db = None
    cursor = None

    try:
        db = get_db()
        cursor = db.cursor()

        cursor.execute("DELETE FROM asset_form WHERE id = %s", (id,))
        db.commit()

        return jsonify({"message": "Deleted successfully"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if cursor:
            cursor.close()
        if db:
            db.close()

@app.route('/master/uqc', methods=['GET'])
def get_uqc():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("SELECT * FROM tbl_uqc_master")
    data = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(data)

@app.route("/asset/upload/<int:asset_id>", methods=["POST"])
def upload_document(asset_id):
    try:
        if "file" not in request.files:
            return jsonify({"error": "No file provided"}), 400

        file = request.files["file"]

        if file.filename == "":
            return jsonify({"error": "Empty filename"}), 400

        if file and allowed_file(file.filename):

            filename = secure_filename(file.filename)

            save_path = os.path.join(app.config["UPLOAD_FOLDER"], filename)
            file.save(save_path)

            db = get_db()
            cursor = db.cursor()

            cursor.execute("""
                INSERT INTO asset_documents
                (asset_id, file_name, file_path)
                VALUES (%s, %s, %s)
            """, (asset_id, filename, save_path))

            db.commit()

            return jsonify({"message": "File uploaded successfully"}), 201

        else:
            return jsonify({"error": "File type not allowed"}), 400

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        if 'cursor' in locals():
            cursor.close()
        if 'db' in locals():
            db.close()

@app.route("/asset/documents/<int:asset_id>", methods=["GET"])
def get_documents(asset_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT id, file_name, uploaded_at
        FROM asset_documents
        WHERE asset_id=%s
    """, (asset_id,))

    documents = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(documents)

from flask import send_from_directory

@app.route("/asset/download/<int:doc_id>", methods=["GET"])
def download_document(doc_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("SELECT * FROM asset_documents WHERE id=%s", (doc_id,))
    doc = cursor.fetchone()

    cursor.close()
    db.close()

    if not doc:
        return jsonify({"error": "Document not found"}), 404

    return send_from_directory(
        directory=app.config["UPLOAD_FOLDER"],
        path=doc["file_name"],
        as_attachment=True
    )

# ---------- ADMIN ----------
@app.route("/admin/users", methods=["GET"])
def get_users():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("SELECT * FROM users")
    users = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(users)

@app.route("/admin/users", methods=["POST"])
def create_user():
    try:
        data = request.json

        username = data.get("username")
        password = data.get("password")
        role = data.get("role")
        rm_id = data.get("rm_id") or None

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            INSERT INTO users (username, password, role, rm_id)
            VALUES (%s, %s, %s, %s)
        """, (username, password, role, rm_id))

        db.commit()

        cursor.close()
        db.close()

        return jsonify({"message": "User created successfully"}), 201

    except Exception as e:
        print("ERROR:", e)
        return jsonify({"error": str(e)}), 500

@app.route("/admin/users/<int:user_id>", methods=["PUT", "OPTIONS"])
def update_user(user_id):
    if request.method == "OPTIONS":
        return '', 200

    try:
        data = request.json

        username = data.get("username")
        password = data.get("password")
        role = data.get("role")
        rm_id = data.get("rm_id") or None

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            UPDATE users
            SET username=%s,
                password=%s,
                role=%s,
                rm_id=%s
            WHERE user_id=%s
        """, (username, password, role, rm_id, user_id))

        db.commit()
        cursor.close()
        db.close()

        return jsonify({"message": "User updated successfully"})

    except Exception as e:
        print("UPDATE ERROR:", e)
        return jsonify({"error": str(e)}), 500
    
# ---------- COMMENT/STATUS-HISTORY ----------
@app.route('/asset/update-status/<int:asset_id>', methods=['PUT'])
def update_status(asset_id):
    try:
        data = request.json
        new_status = data.get("newStatusId")
        comment = data.get("comment")
        user_id = data.get("userId")

        db = get_db()
        cursor = db.cursor(dictionary=True)

        # Get current status
        cursor.execute(
            "SELECT trans_status_id FROM asset_form WHERE id=%s",
            (asset_id,)
        )
        result = cursor.fetchone()

        if not result:
            return jsonify({"error": "Asset not found"}), 404

        old_status = result["trans_status_id"]

        # 🔥 Update main table
        cursor.execute("""
            UPDATE asset_form
            SET trans_status_id=%s
            WHERE id=%s
        """, (new_status, asset_id))

        # 🔥 Insert into status history
        cursor.execute("""
            INSERT INTO asset_status_history
            (asset_id, old_status_id, new_status_id, changed_by, comment)
            VALUES (%s, %s, %s, %s, %s)
        """, (asset_id, old_status, new_status, user_id, comment))

        # 🔥 Insert comment separately
       # if comment:
        #    cursor.execute("""
         #       INSERT INTO asset_comments
          #      (asset_id, user_id, comment)
           #     VALUES (%s, %s, %s)
            #""", (asset_id, user_id, comment))

        db.commit()

        return jsonify({"message": "Status updated successfully"})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        db.close()
        
@app.route('/asset/comments/<int:asset_id>', methods=['GET'])
def get_comments(asset_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT 
            c.comment,
            c.commented_at,
            u.username
        FROM asset_comments c
        JOIN users u ON c.user_id = u.user_id
        WHERE c.asset_id=%s
        ORDER BY c.commented_at DESC
    """, (asset_id,))

    comments = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(comments)

@app.route('/asset/status-history/<int:asset_id>', methods=['GET'])
def get_status_history(asset_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT 
            h.id,
            h.asset_id,
            h.old_status_id,
            h.new_status_id,
            old_s.trans_status_name AS old_status_name,
            new_s.trans_status_name AS new_status_name,
            u.username AS changed_by_username,
            h.changed_at,
            h.comment
        FROM asset_status_history h
        LEFT JOIN tbl_trans_status old_s 
            ON h.old_status_id = old_s.trans_status_id
        LEFT JOIN tbl_trans_status new_s 
            ON h.new_status_id = new_s.trans_status_id
        LEFT JOIN users u 
            ON h.changed_by = u.user_id
        WHERE h.asset_id=%s
        ORDER BY h.changed_at ASC
    """, (asset_id,))

    history = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(history)

# ---------- APPROVER ----------
@app.route('/asset/list/rm', methods=['GET'])
def list_rm_assets():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT 
            a.id,
            a.gross_value,
            a.wdv,
            a.sales_value,
            a.entity_name,
            a.asset_location,
            a.trans_status_id,
            s.trans_status_name AS pending_with,
            st.sales_type_name
        FROM asset_form a
        LEFT JOIN tbl_trans_status s
            ON a.trans_status_id = s.trans_status_id
        LEFT JOIN sales_type st
            ON a.sales_type_id = st.id   -- ✅ THIS IS THE FIX
        WHERE a.trans_status_id IN (1, 2)
        ORDER BY a.id DESC
    """)

    data = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(data)

@app.route('/asset/list/taxation', methods=['GET'])
def list_taxation_assets():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT 
            a.id,
            a.created_at,
            a.tax_invoice_no,
            a.tax_invoice_date,
            a.gross_value,
            a.wdv,
            a.sales_value,
            a.entity_name,
            a.asset_location,
            a.trans_status_id,
            a.validated,
            a.taxation_saved,
            s.trans_status_name AS pending_with,
            st.sales_type_name
        FROM asset_form a
        LEFT JOIN tbl_trans_status s
            ON a.trans_status_id = s.trans_status_id
        LEFT JOIN sales_type st
            ON a.sales_type_id = st.id
        WHERE a.trans_status_id IN (4, 5, 12, 13)
        ORDER BY a.id DESC
    """)

    data = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(data)

@app.route('/asset/full-history/<int:asset_id>', methods=['GET'])
def get_full_history(asset_id):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    cursor.execute("""
        SELECT 
            h.id,
            h.asset_id,
            h.old_status_id,
            h.new_status_id,
            old_s.trans_status_name AS old_status_name,
            new_s.trans_status_name AS new_status_name,
            u.username AS changed_by_username,
            h.changed_at,
            h.comment
        FROM asset_status_history h
        LEFT JOIN tbl_trans_status old_s 
            ON h.old_status_id = old_s.trans_status_id
        LEFT JOIN tbl_trans_status new_s 
            ON h.new_status_id = new_s.trans_status_id
        LEFT JOIN users u 
            ON h.changed_by = u.user_id
        WHERE h.asset_id=%s
        ORDER BY h.changed_at ASC
    """, (asset_id,))

    history = cursor.fetchall()

    cursor.close()
    db.close()

    return jsonify(history)

# ---------- FA Approval Document ----------
@app.route("/asset/fa-upload/<int:asset_id>", methods=["POST"])
def upload_fa_document(asset_id):

    if 'file' not in request.files:
        return jsonify({"error": "No file provided"}), 400

    file = request.files['file']
    user_id = request.form.get("userId")

    if file.filename == "":
        return jsonify({"error": "Empty filename"}), 400

    filename = secure_filename(file.filename)

    filepath = os.path.join(app.config["UPLOAD_FOLDER"], filename)

    file.save(filepath)

    db = get_db()
    cursor = db.cursor()

    cursor.execute("""
        INSERT INTO asset_fa_documents
        (asset_id, file_name, file_path, uploaded_by)
        VALUES (%s,%s,%s,%s)
    """, (asset_id, filename, filename, user_id))

    db.commit()

    cursor.close()

    return jsonify({"message": "FA document uploaded"})

@app.route("/asset/fa-documents/<int:asset_id>", methods=["GET"])
def get_fa_documents(asset_id):

    db = get_db()
    cursor = db.cursor()

    cursor.execute("""
        SELECT id, file_name, file_path
        FROM asset_fa_documents
        WHERE asset_id=%s
        ORDER BY uploaded_at DESC
    """, (asset_id,))

    docs = cursor.fetchall()

    cursor.close()

    result = []

    for doc in docs:
        result.append({
            "id": doc[0],
            "file_name": doc[1],
            "file_path": doc[2]
        })

    return jsonify(result)

# ---------- Tax Document ----------
@app.route('/asset/tax-upload/<int:asset_id>', methods=['POST'])
def upload_tax_file(asset_id):

    print("🔥 TAX UPLOAD API HIT")
    try:
        file = request.files['file']
        user_id = request.form.get("userId")

        filename = file.filename
        filepath = os.path.join("uploads/tax", filename)

        os.makedirs("uploads/tax", exist_ok=True)
        file.save(filepath)

        db = get_db()
        cursor = db.cursor()

        cursor.execute("""
            INSERT INTO asset_tax_documents
            (asset_id, file_name, file_path, uploaded_by)
            VALUES (%s, %s, %s, %s)
        """, (asset_id, filename, filepath, user_id))

        db.commit()

        return jsonify({"message": "File uploaded"}), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
@app.route('/asset/tax-documents/<int:asset_id>', methods=['GET'])
def get_tax_documents(asset_id):

    try:
        print("👉 TAX DOC API HIT:", asset_id)

        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT * FROM asset_tax_documents
            WHERE asset_id=%s
        """, (asset_id,))

        data = cursor.fetchall()

        print("✅ DATA:", data)

        return jsonify(data)

    except Exception as e:
        print("❌ ERROR:", e)
        return jsonify({"error": str(e)}), 500

# ✅ CHANGE 3: Block validate at backend if taxation_saved=0 (taxation never saved)
@app.route('/asset/validate/<int:asset_id>', methods=['PUT'])
def validate_asset(asset_id):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        # 🔥 Get full asset
        cursor.execute("SELECT * FROM asset_form WHERE id=%s", (asset_id,))
        asset = cursor.fetchone()

        if not asset:
            return jsonify({"error": "Asset not found"}), 404

        # ✅ CHANGE 3: Block validate if taxation has never saved
        if not asset.get("taxation_saved"):
            return jsonify({"error": "Please Save the record before Validating"}), 400

        # 🔥 Validate required fields
        required_fields = [
            "entity_name", "asset_location", "gross_value",
            "wdv", "cost_center", "sales_value",
            "consignee_name", "consignee_address"
        ]

        for field in required_fields:
            if not asset.get(field):
                return jsonify({"error": f"{field} is missing"}), 400

        # 🔥 Get items
        cursor.execute("""
            SELECT * FROM asset_item_details WHERE asset_id=%s
        """, (asset_id,))
        items = cursor.fetchall()

        if not items:
            return jsonify({"error": "No items found"}), 400

        # 🔥 GST VALIDATION
        for item in items:
            gst_rate = item.get("gst_rate")
            gst_amount = item.get("gst_amount")

            # Only block if NULL (not if 0)
            if gst_rate is None or gst_amount is None:
                return jsonify({"error": "GST not calculated properly"}), 400

        # ✅ MARK AS VALIDATED
        cursor.execute("""
            UPDATE asset_form
            SET validated=1, trans_status_id=13
            WHERE id=%s
        """, (asset_id,))

        db.commit()

        return jsonify({"message": "Validated successfully"})

    except Exception as e:
        return jsonify({"error": str(e)}), 500

    finally:
        cursor.close()
        db.close()

@app.route('/asset/invoice/<int:asset_id>', methods=['GET'])
def get_invoice_data(asset_id):
    try:
        db = get_db()
        cursor = db.cursor(dictionary=True)

        cursor.execute("""
            SELECT 
                a.*,
                st.sales_type_name,
                c.consigner_name,
                dt.doc_type AS document_type_name,
                tt.type_name AS transaction_type_name
            FROM asset_form a
            LEFT JOIN sales_type st ON a.sales_type_id = st.id
            LEFT JOIN consigner c ON a.consigner_id = c.id
            LEFT JOIN document_type dt ON a.document_type_id = dt.id
            LEFT JOIN transaction_type tt ON a.transaction_type_id = tt.id
            WHERE a.id = %s
        """, (asset_id,))
        asset = cursor.fetchone()

        if not asset:
            cursor.close()
            db.close()
            return jsonify({"error": "Not found"}), 404

        cursor.execute("""
            SELECT 
                aid.*,
                u.uqc_code
            FROM asset_item_details aid
            LEFT JOIN tbl_uqc_master u ON aid.uqc_id = u.id
            WHERE aid.asset_id = %s
        """, (asset_id,))
        items = cursor.fetchall()

        cursor.execute("""
            SELECT * FROM asset_item_gst WHERE asset_id = %s
        """, (asset_id,))
        gst_summary = cursor.fetchall()

        asset['items'] = items
        asset['gst_summary'] = gst_summary

        cursor.close()
        db.close()

        return jsonify(asset)

    except Exception as e:
        import traceback
        traceback.print_exc()   # ← prints full error in your terminal
        return jsonify({"error": str(e)}), 500
    
@app.route('/asset/disposal-report', methods=['GET'])
def disposal_report():
    db = get_db()
    cursor = db.cursor(dictionary=True)

    from_date  = request.args.get('from_date')
    to_date    = request.args.get('to_date')
    status     = request.args.get('status')
    invoice_no = request.args.get('invoice_no')
    request_no = request.args.get('request_no')

    query = """
        SELECT
            a.id,
            a.wdv,
            st.sales_type_name,
            a.sales_value,
            a.gross_value,
            a.entity_name,
            a.asset_location,
            a.tax_invoice_date,
            a.tax_invoice_no,
            tt.type_name        AS transaction_type_name,
            s.trans_status_name AS pending_with,
            dt.doc_type         AS document_type_name,
            a.tax_type,
            a.created_at
        FROM asset_form a
        LEFT JOIN tbl_trans_status s  ON a.trans_status_id = s.trans_status_id
        LEFT JOIN sales_type st       ON a.sales_type_id   = st.id
        LEFT JOIN transaction_type tt ON a.transaction_type_id = tt.id
        LEFT JOIN document_type dt    ON a.document_type_id    = dt.id
        WHERE 1=1
    """
    params = []

    if from_date:
        query += " AND DATE(a.tax_invoice_date) >= %s"
        params.append(from_date)
    if to_date:
        query += " AND DATE(a.tax_invoice_date) <= %s"
        params.append(to_date)
    if status and status != "":
        query += " AND s.trans_status_name = %s"
        params.append(status)
    if invoice_no:
        query += " AND a.tax_invoice_no LIKE %s"
        params.append(f"%{invoice_no}%")
    if request_no:
        clean_id = request_no.replace("ASSID", "").strip()
        if clean_id:
            query += " AND CAST(a.id AS CHAR) LIKE %s"
            params.append(f"%{clean_id}%")

    query += " ORDER BY a.id DESC"

    cursor.execute(query, params)
    data = cursor.fetchall()
    cursor.close()
    db.close()
    return jsonify(data)

# ---------- RUN ----------
if __name__ == '__main__':
    app.run(debug=True, host="0.0.0.0", port=5001)
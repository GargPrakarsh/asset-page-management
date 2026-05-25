import "./UserModal.css";
import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useTheme } from "../context/ThemeContext";
import API_URL from "../config";

export default function UserModal({ editData, onClose, onSuccess }) {

    const isEditMode = !!editData;
    const { isDark } = useTheme();

    const [form, setForm] = useState({
        username: "",
        password: "",
        role: "",
        rm_id: ""
    });

    const [errors, setErrors] = useState({});

    // 🔥 Prefill in edit mode
    useEffect(() => {
        if (editData) {
            setForm({
                username: editData.username || "",
                password: editData.password || "",
                role: editData.role || "",
                rm_id: editData.rm_id || ""
            });
        }
    }, [editData]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // 🔥 Validation
    const validate = () => {
        let newErrors = {};

        if (!form.username) newErrors.username = "Username required";
        if (!form.password) newErrors.password = "Password required";
        if (!form.role) newErrors.role = "Role required";

        if (form.role === "requester" && !form.rm_id) {
            newErrors.rm_id = "RM ID required for requester";
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = async () => {

        if (!validate()) return;

        try {
            if (isEditMode) {
                await axios.put(
                    `${API_URL}/admin/users/${editData.user_id}`,
                    form
                );
                toast.success("User updated successfully");
            } else {
                await axios.post(
                    "${API_URL}/admin/users",
                    form
                );
                toast.success("User created successfully");
            }

            onSuccess();

        } catch (err) {
            console.error("Error saving user:", err);
            toast.error("Operation failed");
        }
    };

    return (
        <div className={`modal-overlay ${isDark ? "theme-dark" : "theme-light"}`}>
            <div className="modal-card">

                {/* ===== HEADER ===== */}
                <div className="modal-header">
                    <h2>{isEditMode ? "Edit User" : "Create New User"}</h2>
                    <span className="close-btn" onClick={onClose}>✕</span>
                </div>

                {/* ===== FORM ===== */}
                <form className="modal-form">

                    <label>Username *</label>
                    <input
                        name="username"
                        value={form.username}
                        onChange={handleChange}
                        className={errors.username ? "input-error" : ""}
                    />
                    {errors.username && <span className="error-text">{errors.username}</span>}

                    <label>Password *</label>
                    <input
                        name="password"
                        type="text"
                        value={form.password}
                        onChange={handleChange}
                        className={errors.password ? "input-error" : ""}
                    />
                    {errors.password && <span className="error-text">{errors.password}</span>}

                    <label>Role *</label>
                    <select
                        name="role"
                        value={form.role}
                        onChange={handleChange}
                        className={errors.role ? "input-error" : ""}
                    >
                        <option value="">Select Role</option>
                        <option value="admin">Admin</option>
                        <option value="requester">Requester</option>
                        <option value="approver">Approver</option>
                        <option value="taxation">Taxation</option>
                        <option value="fa">FA</option>
                    </select>
                    {errors.role && <span className="error-text">{errors.role}</span>}

                    {form.role === "requester" && (
                        <>
                            <label>RM ID *</label>
                            <input
                                name="rm_id"
                                value={form.rm_id}
                                onChange={handleChange}
                                className={errors.rm_id ? "input-error" : ""}
                            />
                            {errors.rm_id && <span className="error-text">{errors.rm_id}</span>}
                        </>
                    )}

                    {/* ===== ACTIONS ===== */}
                    <div className="modal-actions">
                        <button type="button" className="save-btn" onClick={handleSave}>
                            {isEditMode ? "Update" : "Create"}
                        </button>

                        <button type="button" className="cancel-btn" onClick={onClose}>
                            Cancel
                        </button>
                    </div>

                </form>

            </div>
        </div>
    );
}
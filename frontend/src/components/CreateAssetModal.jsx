import React from "react";
import "./CreateAssetModal.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import { useTheme } from "../context/ThemeContext";
import API_URL from "../config";

export default function CreateAssetModal({
    onClose,
    editData,
    approverMode = false,
    faMode = false,
    taxationMode = false
}) {

    const isEditMode = !!editData;
    const { isDark } = useTheme();

    const [form, setForm] = useState({
        tax_invoice_no: "",
        tax_invoice_date: ""
    });
    const [salesTypes, setSalesTypes] = useState([]);
    const [assetCategories, setAssetCategories] = useState([]);
    const [unitCategories, setUnitCategories] = useState([]);
    const [documentTypes, setDocumentTypes] = useState([]);
    const [transactionTypes, setTransactionTypes] = useState([]);
    const [entities, setEntities] = useState([]);
    const [consigners, setConsigners] = useState([]);
    const [gstSummary, setGstSummary] = useState([]);
    const [isValidated, setIsValidated] = useState(false);
    // isSaved: true when data is confirmed saved in DB this session OR was already saved before (trans_status_id=4 & not yet validated)
    const [isSaved, setIsSaved] = useState(false);

    const [taxSelectedFiles, setTaxSelectedFiles] = useState([]);
    const [taxDocuments, setTaxDocuments] = useState([]);

    const isEditable =
        !approverMode &&
        !faMode &&
        !taxationMode &&
        (!isEditMode ||
            editData?.trans_status_id === 6 ||
            editData?.trans_status_id === 10 ||
            editData?.trans_status_id === 11);

    const isTaxEditable =
        taxationMode && editData?.trans_status_id === 4;
    const isWithoutTax = taxationMode && form.tax_type === "Without Tax";
    const isRMInProgress = editData?.trans_status_id === 1; // replace 3 with actual RM ID
    const isUploadAllowed =
        (!isRMInProgress && !taxationMode) || faMode;
    const [errors, setErrors] = useState({});

    const [selectedFiles, setSelectedFiles] = useState([]);
    const [documents, setDocuments] = useState([]);

    const [faSelectedFiles, setFaSelectedFiles] = useState([]);
    const [faDocuments, setFaDocuments] = useState([]);

    // ✅ UNIFIED comment state — used by ALL roles (requester, approver, FA, taxation)
    const [approverComment, setApproverComment] = useState("");
    const [history, setHistory] = useState([]);

    const [historyAsset, setHistoryAsset] = useState(null);
    const [showHistory, setShowHistory] = useState(false);

    const handleViewHistory = async (asset) => {
        setHistoryAsset(asset);
        setShowHistory(true);
    };

    const handleCloseHistory = () => {
        setShowHistory(false);
        setHistoryAsset(null);
    };

    const validateForm = () => {
        let newErrors = {};

        // Basic Fields
        if (!form.sales_type_id) newErrors.sales_type_id = "Required";
        if (!form.asset_category_id) newErrors.asset_category_id = "Required";
        if (!form.entity_id) newErrors.entity_id = "Required";
        if (!form.unit_category_id) newErrors.unit_category_id = "Required";
        if (!form.entity_name) newErrors.entity_name = "Required";
        if (!form.asset_location) newErrors.asset_location = "Required";
        if (!form.gross_value) newErrors.gross_value = "Required";
        if (!form.wdv) newErrors.wdv = "Required";
        if (!form.cost_center) newErrors.cost_center = "Required";
        if (!form.sales_value) newErrors.sales_value = "Required";

        if (!form.consigner_id) newErrors.consigner_id = "Required";
        if (!form.consigner_address) newErrors.consigner_address = "Required";
        if (!form.consigner_location) newErrors.consigner_location = "Required";
        if (!form.consigner_gstin) newErrors.consigner_gstin = "Required";

        if (!form.consignee_name) newErrors.consignee_name = "Required";
        if (!form.consignee_address) newErrors.consignee_address = "Required";
        if (!form.consignee_location) newErrors.consignee_location = "Required";
        if (!form.consignee_gstin) newErrors.consignee_gstin = "Required";
        if (!form.consignee_cost_center) newErrors.consignee_cost_center = "Required";

        if (!form.ship_to_name) newErrors.ship_to_name = "Required";
        if (!form.ship_to_address) newErrors.ship_to_address = "Required";
        if (!form.ship_to_gstin) newErrors.ship_to_gstin = "Required";

        if (!form.document_type_id) newErrors.document_type_id = "Required";
        if (!form.transaction_type_id) newErrors.transaction_type_id = "Required";
        if (!form.tax_type) newErrors.tax_type = "Required";


        // Item Validation
        if (items.length === 0) {
            newErrors.items = "At least one item required";
        } else {
            items.forEach((item, index) => {
                if (!item.description)
                    newErrors[`item_description_${index}`] = "Required";
                if (!item.uqc_id)
                    newErrors[`item_uqc_${index}`] = "Required";
                if (!item.quantity || item.quantity <= 0)
                    newErrors[`item_quantity_${index}`] = "Required";
                if (!item.rate || item.rate <= 0)
                    newErrors[`item_rate_${index}`] = "Required";
                if (!item.hsn_code)
                    newErrors[`item_hsn_${index}`] = "Required";
            });
        }

        setErrors(newErrors);

        return Object.keys(newErrors).length === 0;
    };

    useEffect(() => {
        console.log("EDIT DATA:", editData);

        if (editData?.id) {

            // 🔥 FETCH FULL DATA
            axios.get(`${API_URL}/asset/${editData.id}`)
                .then(res => {
                    const fullData = res.data;

                    console.log("FULL DATA:", fullData);

                    // 🔥 FIX: Normalize date from DB datetime string → yyyy-MM-dd for <input type="date">
                    const normalizeDate = (val) => {
                        if (!val) return "";
                        if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
                        const d = new Date(val);
                        if (isNaN(d.getTime())) return "";
                        return d.toISOString().slice(0, 10);
                    };

                    setForm({
                        ...fullData,
                        id: fullData.id || "",
                        tax_invoice_date: normalizeDate(fullData.tax_invoice_date)
                    });

                    // ✅ Pre-fill the unified comment box from saved comments
                    if (fullData.comments) {
                        setApproverComment(fullData.comments);
                    }

                    if (fullData.items && fullData.items.length > 0) {
                        const loadedItems = fullData.tax_type === "Without Tax"
                            ? fullData.items.map(item => {
                                const qty = parseFloat(item.quantity) || 0;
                                const rate = parseFloat(item.rate) || 0;
                                const amount = qty * rate;
                                return {
                                    ...item,
                                    gst_rate: "0",
                                    gst_amount: "0.00",
                                    item_rate: rate.toFixed(2),
                                    taxable_value: amount.toFixed(2),
                                    total_amount: amount.toFixed(2),
                                };
                            })
                            : fullData.items;
                        setItems(loadedItems);
                    }

                    if (fullData.gst_summary) {
                        setGstSummary(fullData.gst_summary);
                    }

                    // 🔥 FIX: Load dropdowns from fullData.asset_category_id (not editData)
                    // editData is a shallow list row and may have stale/missing category_id
                    const categoryId = fullData.asset_category_id;
                    if (categoryId) {
                        axios.get(`${API_URL}/master/entity/${categoryId}`)
                            .then(res => setEntities(res.data));
                        axios.get(`${API_URL}/master/consigner/${categoryId}`)
                            .then(res => setConsigners(res.data));
                    }

                    // 🔥 FIX: Allow Validate after close/reopen — if record is in taxation
                    // status (4) and not yet validated, treat it as already saved in DB
                    if (taxationMode && (fullData.trans_status_id === 4 || fullData.trans_status_id === 13)) {
                        setIsSaved(fullData.taxation_saved === 1);
                    }
                    if (fullData.validated === 1 || fullData.trans_status_id === 13) {
                        setIsValidated(true);
                    }
                });

            // 🔥 EXISTING CALLS (KEEP THEM)
            fetchDocuments(editData.id);
            fetchFADocuments(editData.id);
            fetchTaxDocuments(editData.id);

            axios.get(
                `${API_URL}/asset/full-history/${editData.id}`
            ).then(res => setHistory(res.data));
        }

    }, [editData]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setIsSaved(false); // re-lock Validate if form is edited after Save
        setIsValidated(false);
        setForm({ ...form, [name]: value });

        // ✅ When tax_type changes, recalculate all items immediately
        if (name === "tax_type") {
            const isNowWithoutTax = value === "Without Tax";
            setItems(prev => prev.map(item => {
                const qty = parseFloat(item.quantity) || 0;
                const rate = parseFloat(item.rate) || 0;
                const amount = qty * rate;
                const gstRate = isNowWithoutTax ? 0 : (parseFloat(item.gst_rate) || 0);
                const gstAmount = amount * (gstRate / 100);
                const totalAmount = amount + gstAmount;
                return {
                    ...item,
                    gst_rate: isNowWithoutTax ? "0" : item.gst_rate,
                    item_rate: rate.toFixed(2),
                    taxable_value: amount.toFixed(2),
                    gst_amount: gstAmount.toFixed(2),
                    total_amount: totalAmount.toFixed(2),
                };
            }));
        }

        if (name === "asset_category_id") {

            setForm(prev => ({
                ...prev,
                asset_category_id: value,
                entity_id: "",
                consigner_id: ""
            }));

            axios.get(`${API_URL}/master/entity/${value}`)
                .then(res => setEntities(res.data))
                .catch(err => console.log(err));

            axios.get(`${API_URL}/master/consigner/${value}`)
                .then(res => setConsigners(res.data))
                .catch(err => console.log(err));
        }
    };

    useEffect(() => {
        axios.get(`${API_URL}/master/sales-type`)
            .then(res => setSalesTypes(res.data));

        axios.get(`${API_URL}/master/asset-category`)
            .then(res => setAssetCategories(res.data));

        axios.get(`${API_URL}/master/unit-category`)
            .then(res => setUnitCategories(res.data));

        axios.get(`${API_URL}/master/document-type`)
            .then(res => setDocumentTypes(res.data));

        axios.get(`${API_URL}/master/transaction-type`)
            .then(res => setTransactionTypes(res.data));

        axios.get(`${API_URL}/master/uqc`)
            .then(res => setUqcList(res.data))
            .catch(err => console.log(err));

    }, []);

    const [items, setItems] = useState([
        {
            description: "",
            uqc_id: "",
            quantity: "",
            rate: "",
            amount: "",
            hsn_code: "",
            gst_rate: "",
            item_rate: "",
            taxable_value: "",
            gst_amount: "",
            total_amount: ""
        }
    ]);

    const [uqcList, setUqcList] = useState([]);

    const addItemRow = () => {
        setItems([
            ...items,
            {
                description: "",
                uqc_id: "",
                quantity: "",
                rate: "",
                amount: "",
                hsn_code: "",
                gst_rate: "",
                item_rate: "",
                taxable_value: "",
                gst_amount: "",
                total_amount: ""
            }
        ]);
    };

    const deleteItemRow = (index) => {
        const updated = [...items];
        updated.splice(index, 1);
        setItems(updated);
    };

    const handleItemChange = (index, e) => {

        const { name, value } = e.target;

        const updated = [...items];
        setIsSaved(false); // re-lock Validate if items are edited after Save
        setIsValidated(false);

        updated[index][name] = value;

        const qty = parseFloat(updated[index].quantity) || 0;
        const rate = parseFloat(updated[index].rate) || 0;

        const amount = qty * rate;

        updated[index].amount = amount.toFixed(2);

        if (taxationMode) {

            // ✅ If Without Tax, force gst_rate to 0 regardless of what user types
            if (form.tax_type === "Without Tax") {
                updated[index].gst_rate = "0";
            }

            const gstRate = parseFloat(updated[index].gst_rate) || 0;

            const itemRate = rate;

            const taxableValue = amount;

            const gstAmount = taxableValue * (gstRate / 100);

            const totalAmount = taxableValue + gstAmount;

            updated[index].item_rate = itemRate.toFixed(2);
            updated[index].taxable_value = taxableValue.toFixed(2);
            updated[index].gst_amount = gstAmount.toFixed(2);
            updated[index].total_amount = totalAmount.toFixed(2);

        }

        setItems(updated);

    };

    const totalAmount = items.reduce(
        (sum, item) => sum + (parseFloat(item.total_amount) || parseFloat(item.amount) || 0),
        0
    );

    const handleFileChange = (e) => {
        const files = Array.from(e.target.files);
        setSelectedFiles(files);
    };

    const handleFAFileChange = (e) => {
        const files = Array.from(e.target.files);
        setFaSelectedFiles(files);
    };

    const fetchDocuments = async (assetId) => {
        try {
            const res = await axios.get(
                `${API_URL}/asset/documents/${assetId}`
            );
            setDocuments(res.data);
        } catch (err) {
            console.error("Error fetching documents:", err);
        }
    };

    const fetchFADocuments = async (assetId) => {

        try {

            const res = await axios.get(
                `${API_URL}/asset/fa-documents/${assetId}`
            );

            setFaDocuments(res.data);

        } catch (err) {

            console.error("Error fetching FA docs:", err);

        }

    };

    const uploadFiles = async (assetId) => {
        if (!selectedFiles || selectedFiles.length === 0) return;

        try {
            for (let file of selectedFiles) {
                const formData = new FormData();
                formData.append("file", file);

                await axios.post(
                    `${API_URL}/asset/upload/${assetId}`,
                    formData,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data"
                        }
                    }
                );
            }
        } catch (err) {
            console.error("Upload failed:", err);
            toast.error("File upload failed");
        }
    };

    const uploadFAFiles = async (assetId) => {

        if (!faSelectedFiles || faSelectedFiles.length === 0) return;

        try {

            const user = JSON.parse(localStorage.getItem("user"));

            for (let file of faSelectedFiles) {

                const formData = new FormData();
                formData.append("file", file);
                formData.append("userId", user.user_id);

                await axios.post(
                    `${API_URL}/asset/fa-upload/${assetId}`,
                    formData,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data"
                        }
                    }
                );

            }

        } catch (err) {

            console.error("FA upload failed:", err);

        }

    };

    const fetchTaxDocuments = async (assetId) => {
        try {
            const res = await axios.get(
                `${API_URL}/asset/tax-documents/${assetId}`
            );
            setTaxDocuments(res.data);
        } catch (err) {
            console.error("Error fetching tax docs:", err);
        }
    };

    const handleTaxFileChange = (e) => {
        const files = Array.from(e.target.files);
        setTaxSelectedFiles(files);
    };

    const uploadTaxFiles = async (assetId) => {

        if (!taxSelectedFiles.length) return;

        try {
            const user = JSON.parse(localStorage.getItem("user"));

            for (let file of taxSelectedFiles) {

                const formData = new FormData();
                formData.append("file", file);
                formData.append("userId", user.user_id);

                await axios.post(
                    `${API_URL}/asset/tax-upload/${assetId}`,
                    formData,
                    {
                        headers: {
                            "Content-Type": "multipart/form-data"
                        }
                    }
                );
            }

            // ✅ REFRESH UI
            await fetchTaxDocuments(assetId);

            // ✅ CLEAR selection
            setTaxSelectedFiles([]);

        } catch (err) {
            console.error("Tax upload failed:", err);
        }
    };

    const canDeleteItems =
        !approverMode &&
        !faMode &&
        !taxationMode &&
        isEditable;

    const handleStatusChange = async (statusId) => {

        if ((statusId === 7 || statusId === 10 || statusId === 12) && !approverComment.trim()) {
            toast.warning("Comment is mandatory for Reject / Refer Back");
            return;
        }

        try {
            const user = JSON.parse(localStorage.getItem("user"));
            const userId = user.user_id;

            await axios.put(
                `${API_URL}/asset/update-status/${editData.id}`,
                {
                    newStatusId: statusId,
                    comment: approverComment,
                    comments: approverComment,   // ✅ also update the comments column in asset_form
                    userId: userId
                }
            );

            toast.success("Status updated successfully");
            onClose();

        } catch (err) {
            console.error(err);
            toast.error("Failed to update status");
        }
    };

    const handleFAReject = async () => {

        const confirmDelete = window.confirm(
            "Are you sure you want to reject and delete this asset?"
        );

        if (!confirmDelete) return;

        try {

            const user = JSON.parse(localStorage.getItem("user"));

            // Step 1: update status to FA Rejected (8)
            await axios.put(
                `${API_URL}/asset/update-status/${editData.id}`,
                {
                    newStatusId: 8,
                    comment: approverComment,
                    comments: approverComment,   // ✅ also update the comments column in asset_form
                    userId: user.user_id
                }
            );

            // Step 2: delete record
            await axios.delete(
                `${API_URL}/asset/delete/${editData.id}`
            );

            toast.success("Asset rejected and deleted");

            onClose();

        } catch (err) {

            console.error(err);
            toast.error("Failed to reject asset");

        }

    };

    const handleSave = async (statusId) => {

        const validItems = items.filter(item =>
            item.description || item.quantity || item.rate
        );

        if (!taxationMode && statusId === 1) {
            const isValid = validateForm();
            if (!isValid) {
                toast.warning("Please fill all mandatory fields before submitting");
                return;
            }
        }

        if (validItems.length === 0 && (taxationMode || statusId === 1)) {
            toast.warning("Please fill item details properly");
            return;
        }

        try {
            const formWithStatus = {
                ...editData,     // ✅ IMPORTANT: include full existing data
                ...form,         // overwrite only edited fields
                items: validItems,
                comments: approverComment,   // ✅ always use the unified comment box value
                trans_status_id:
                    form?.trans_status_id === 11
                        ? 2
                        : (statusId || form.trans_status_id)
            };

            let assetId = form.id;

            if (isEditMode) {

                const user = JSON.parse(localStorage.getItem("user"));
                console.log("FINAL PAYLOAD:", formWithStatus);

                await axios.put(
                    `${API_URL}/asset/update/${form.id}`,
                    {
                        ...formWithStatus,
                        updated_by: user.user_id,
                        role: taxationMode ? "taxation" : user.role
                    }
                );
                assetId = form.id;
            } else {

                const user = JSON.parse(localStorage.getItem("user"));

                const response = await axios.post(
                    `${API_URL}/asset/create`,
                    {
                        ...formWithStatus,
                        created_by: user.user_id
                    }
                );

                assetId = response.data.asset_id;

                setForm(prev => ({
                    ...prev,
                    id: assetId
                }));
            }

            // 🔥 Upload files AFTER asset saved
            await uploadFiles(assetId);

            // 🔥 FIX: In taxation mode, also upload tax files on Save
            if (taxationMode) {
                await uploadTaxFiles(assetId);
            }

            if (!taxationMode) {
                toast.success("Asset saved successfully");
                onClose();
            } else {
                // 🔥 FIX: Don't close modal — let user Validate after Save
                setIsSaved(true);
                toast.success("Saved successfully. You can now click Validate.");
            }

        } catch (error) {
            console.error("Error saving asset:", error);
            toast.error("Failed to save asset");
        }
    };

    const getGSTSummary = () => {

        // ✅ If Without Tax, always return empty — no GST to show
        if (form.tax_type === "Without Tax") return [];

        const summary = {};
        items.forEach(item => {
            const rate = parseFloat(item.gst_rate);
            const amount = parseFloat(item.gst_amount);
            if (!rate || !amount) return;
            if (!summary[rate]) {
                summary[rate] = 0;
            }
            summary[rate] += amount;
        });

        return Object.entries(summary).map(([rate, amount]) => ({
            rate: parseFloat(rate),
            amount
        }));
    };

    const handleValidate = async () => {

        // ✅ Must be saved first
        if (!isSaved) {
            toast.warning("Please Save before validating");
            return;
        }

        // ✅ Tax Invoice No and Date are mandatory
        if (!form.tax_invoice_no || !form.tax_invoice_no.trim()) {
            toast.warning("Tax Invoice Number is mandatory");
            return;
        }

        if (!form.tax_invoice_date || !form.tax_invoice_date.trim()) {
            toast.warning("Tax Invoice Date is mandatory");
            return;
        }

        // ✅ FULL FORM VALIDATION
        const isFormValid = validateForm();

        if (!isFormValid) {
            toast.warning("Please fill all mandatory fields");
            return;
        }

        // ✅ ITEM VALIDATION
        for (let item of items) {

            if (!item.description || !item.quantity || !item.rate || !item.hsn_code) {
                toast.warning("Please fill all item fields");
                return;
            }

            // ✅ GST Rate mandatory only if With Tax
            if (form.tax_type !== "Without Tax") {
                if (!item.gst_rate || parseFloat(item.gst_rate) <= 0) {
                    toast.warning("GST Rate is mandatory for With Tax");
                    return;
                }

                if (!item.gst_amount || parseFloat(item.gst_amount) <= 0) {
                    toast.error("GST calculation invalid");
                    return;
                }
            }
        }

        // ✅ GST SUMMARY VALIDATION — skip for Without Tax
        if (form.tax_type !== "Without Tax") {
            const totalGST = getGSTSummary().reduce((sum, g) => sum + g.amount, 0);
            if (totalGST <= 0) {
                toast.warning("Total GST cannot be zero");
                return;
            }
        }

        try {

            await axios.put(
                `${API_URL}/asset/validate/${form.id}`,
                {
                    userId: JSON.parse(localStorage.getItem("user")).user_id
                }
            );

            setIsValidated(true);

            toast.success("Validated successfully");

        } catch (err) {
            console.error(err);
            toast.error("Validation failed");
        }
    };

    const handleApprove = async () => {

        if (!isValidated) {
            toast.warning("Please Validate before Approving");
            return;
        }

        try {

            await handleStatusChange(5);

        } catch (err) {
            console.error(err);
            toast.error("Approval failed");
        }
    };

    const handleFAApprove = async () => {
        try {
            await uploadFAFiles(form.id);
            await fetchFADocuments(form.id);
            await handleStatusChange(4);
        } catch (err) {
            console.error(err);
            toast.error("FA Approval failed");
        }
    };

    return (
        <div className={`modal-overlay ${isDark ? "theme-dark" : "theme-light"}`}>
            <div className="modal-container">

                {/* ===== MODAL HEADER ===== */}
                <div className="modal-header">
                    <h2>
                        {isEditMode ? "Edit Asset Details" : "Add New Asset Details"}
                    </h2>
                    <button className="close-btn" onClick={onClose}>✕</button>
                </div>

                <div className="modal-body">

                    {/* ================= BASIC INFO ================= */}
                    <div className="form-section">
                        <h3>Basic Information</h3>

                        <div className="grid-2">

                            <div className="form-group">
                                <label>Sales Type<span className="required">*</span></label>
                                <select name="sales_type_id" value={form.sales_type_id || ""} onChange={handleChange} disabled={!isEditable} className={errors.sales_type_id ? "input-error" : ""}>
                                    <option value="">Select Sales Type</option>
                                    {salesTypes.map(s =>
                                        <option key={s.id} value={s.id}>{s.sales_type_name}</option>
                                    )}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Asset Category<span className="required">*</span></label>
                                <select name="asset_category_id" value={form.asset_category_id || ""} onChange={handleChange} disabled={!isEditable} className={errors.asset_category_id ? "input-error" : ""}>
                                    <option value="">Select Asset Category</option>
                                    {assetCategories.map(a =>
                                        <option key={a.id} value={a.id}>{a.category_name}</option>
                                    )}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Company / Entity<span className="required">*</span></label>
                                <select
                                    name="entity_id"
                                    value={form.entity_id || ""}
                                    onChange={handleChange}
                                    disabled={!isEditable || !form.asset_category_id}
                                    className={errors.entity_id ? "input-error" : ""}>
                                    <option value="">Select Company / Entity</option>
                                    {entities.map(e =>
                                        <option key={e.id} value={e.id}>{e.entity_name}</option>
                                    )}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Unit Category<span className="required">*</span></label>
                                <select name="unit_category_id" value={form.unit_category_id || ""} onChange={handleChange} disabled={!isEditable} className={errors.unit_category_id ? "input-error" : ""}>
                                    <option value="">Select Unit Category</option>
                                    {unitCategories.map(u =>
                                        <option key={u.id} value={u.id}>{u.unit_name}</option>
                                    )}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Entity Name<span className="required">*</span></label>
                                <input name="entity_name"
                                    className={errors.entity_name ? "input-error" : ""}
                                    value={form.entity_name || ""} placeholder="Enter Entity Name" onChange={handleChange} disabled={!isEditable} />
                            </div>

                            <div className="form-group">
                                <label>Asset Location<span className="required">*</span></label>
                                <input name="asset_location"
                                    className={errors.asset_location ? "input-error" : ""}
                                    value={form.asset_location || ""} placeholder="Enter Asset Location" onChange={handleChange} disabled={!isEditable} />
                            </div>

                            <div className="form-group">
                                <label>Gross Value<span className="required">*</span></label>
                                <input name="gross_value"
                                    className={errors.gross_value ? "input-error" : ""}
                                    value={form.gross_value || ""} placeholder="Enter Gross Value" onChange={handleChange} disabled={!isEditable} />
                            </div>

                            <div className="form-group">
                                <label>WDV<span className="required">*</span></label>
                                <input name="wdv"
                                    className={errors.wdv ? "input-error" : ""}
                                    value={form.wdv || ""} placeholder="Enter WDV Value" onChange={handleChange} disabled={!isEditable} />
                            </div>

                            <div className="form-group">
                                <label>Cost Center<span className="required">*</span></label>
                                <input name="cost_center"
                                    className={errors.cost_center ? "input-error" : ""}
                                    value={form.cost_center || ""} placeholder="Enter Cost Center" onChange={handleChange} disabled={!isEditable} />
                            </div>

                            <div className="form-group">
                                <label>Sales Value<span className="required">*</span></label>
                                <input name="sales_value"
                                    className={errors.sales_value ? "input-error" : ""}
                                    value={form.sales_value || ""} placeholder="Enter Sales Value" onChange={handleChange} disabled={!isEditable} />
                            </div>

                        </div>
                    </div>

                    {/* ================= CONSIGNER ================= */}
                    <div className="form-section">
                        <h3>Consigner Details</h3>

                        <div className="grid-2">

                            <div className="form-group">
                                <label>Consigner<span className="required">*</span></label>
                                <select
                                    name="consigner_id"
                                    value={form.consigner_id || ""}
                                    onChange={handleChange}
                                    disabled={!isEditable || !form.asset_category_id}
                                    className={errors.consigner_id ? "input-error" : ""}>
                                    <option value="">Select Consigner</option>
                                    {consigners.map(c =>
                                        <option key={c.id} value={c.id}>{c.consigner_name}</option>
                                    )}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Consigner Address<span className="required">*</span></label>
                                <input name="consigner_address"
                                    className={errors.consigner_address ? "input-error" : ""}
                                    value={form.consigner_address || ""} placeholder="Enter Consigner Address" onChange={handleChange} disabled={!isEditable} />
                            </div>

                            <div className="form-group">
                                <label>Consigner Location<span className="required">*</span></label>
                                <input name="consigner_location"
                                    className={errors.consigner_location ? "input-error" : ""}
                                    value={form.consigner_location || ""} placeholder="Enter Consigner Location" onChange={handleChange} disabled={!isEditable} />
                            </div>

                            <div className="form-group">
                                <label>Consigner GSTIN<span className="required">*</span></label>
                                <input name="consigner_gstin"
                                    className={errors.consigner_gstin ? "input-error" : ""}
                                    value={form.consigner_gstin || ""} placeholder="Enter Consigner GSTIN" onChange={handleChange} disabled={!isEditable} />
                            </div>

                        </div>
                    </div>

                    {/* ================= CONSIGNEE ================= */}
                    <div className="form-section">
                        <h3>Consignee Details</h3>

                        <div className="grid-2">

                            <div className="form-group">
                                <label>Consignee Name<span className="required">*</span></label>
                                <input name="consignee_name"
                                    value={form.consignee_name || ""}
                                    placeholder="Enter Consignee Name"
                                    onChange={handleChange} disabled={!isEditable}
                                    className={errors.consignee_name ? "input-error" : ""} />
                            </div>

                            <div className="form-group">
                                <label>Consignee Address<span className="required">*</span></label>
                                <input name="consignee_address"
                                    value={form.consignee_address || ""}
                                    placeholder="Enter Consignee Address"
                                    onChange={handleChange} disabled={!isEditable}
                                    className={errors.consignee_address ? "input-error" : ""} />
                            </div>

                            <div className="form-group">
                                <label>Consignee Location<span className="required">*</span></label>
                                <input name="consignee_location"
                                    value={form.consignee_location || ""}
                                    placeholder="Enter Consignee Location"
                                    onChange={handleChange} disabled={!isEditable}
                                    className={errors.consignee_location ? "input-error" : ""} />
                            </div>

                            <div className="form-group">
                                <label>Consignee GSTIN<span className="required">*</span></label>
                                <input name="consignee_gstin"
                                    value={form.consignee_gstin || ""}
                                    placeholder="Enter Consignee GSTIN"
                                    onChange={handleChange} disabled={!isEditable}
                                    className={errors.consignee_gstin ? "input-error" : ""} />
                            </div>

                            <div className="form-group">
                                <label>Consignee Cost Center<span className="required">*</span></label>
                                <input name="consignee_cost_center"
                                    value={form.consignee_cost_center || ""}
                                    placeholder="Enter Cost Center"
                                    onChange={handleChange} disabled={!isEditable}
                                    className={errors.consignee_cost_center ? "input-error" : ""} />
                            </div>

                        </div>
                    </div>

                    {/* ================= SHIP TO ================= */}
                    <div className="form-section">
                        <h3>Ship To Details</h3>

                        <div className="grid-2">

                            <div className="form-group">
                                <label>Ship To Name<span className="required">*</span></label>
                                <input name="ship_to_name"
                                    value={form.ship_to_name || ""}
                                    placeholder="Enter Ship To Name"
                                    onChange={handleChange} disabled={!isEditable}
                                    className={errors.ship_to_name ? "input-error" : ""} />
                            </div>

                            <div className="form-group">
                                <label>Ship To Address<span className="required">*</span></label>
                                <input name="ship_to_address"
                                    value={form.ship_to_address || ""}
                                    placeholder="Enter Ship To Address"
                                    onChange={handleChange} disabled={!isEditable}
                                    className={errors.ship_to_address ? "input-error" : ""} />
                            </div>

                            <div className="form-group">
                                <label>Ship To GSTIN<span className="required">*</span></label>
                                <input name="ship_to_gstin"
                                    value={form.ship_to_gstin || ""}
                                    placeholder="Enter Ship To GSTIN"
                                    onChange={handleChange} disabled={!isEditable}
                                    className={errors.ship_to_gstin ? "input-error" : ""} />
                            </div>

                        </div>
                    </div>

                    {/* ================= DOCUMENT ================= */}
                    <div className="form-section">
                        <h3>Document / Transaction</h3>

                        <div className="grid-2">

                            <div className="form-group">
                                <label>Document Type<span className="required">*</span></label>
                                <select name="document_type_id" value={form.document_type_id || ""} onChange={handleChange} disabled={!isEditable} className={errors.document_type_id ? "input-error" : ""}>
                                    <option value="">Select Document Type</option>
                                    {documentTypes.map(d =>
                                        <option key={d.id} value={d.id}>{d.doc_type}</option>
                                    )}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Transaction Type<span className="required">*</span></label>
                                <select name="transaction_type_id" value={form.transaction_type_id || ""} onChange={handleChange} disabled={!isEditable} className={errors.transaction_type_id ? "input-error" : ""}>
                                    <option value="">Select Transaction Type</option>
                                    {transactionTypes.map(t =>
                                        <option key={t.id} value={t.id}>{t.type_name}</option>
                                    )}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Tax Type<span className="required">*</span></label>
                                <select name="tax_type" value={form.tax_type || ""} onChange={handleChange} disabled={!isEditable} className={errors.tax_type ? "input-error" : ""}>
                                    <option value="">Select Tax Type</option>
                                    <option value="With Tax">With Tax</option>
                                    <option value="Without Tax">Without Tax</option>
                                </select>
                            </div>

                        </div>

                    </div>

                    {taxationMode && (
                        <div className="form-section">
                            <h3>Taxation Details</h3>

                            <div className="grid-2">

                                <div className="form-group">
                                    <label>Tax Invoice No</label>
                                    <input
                                        name="tax_invoice_no"
                                        value={form.tax_invoice_no || ""}
                                        placeholder="Enter Tax Invoice Number"
                                        onChange={handleChange}
                                        disabled={!isTaxEditable}
                                    />
                                </div>

                                <div className="form-group">
                                    <label>Tax Invoice Date</label>
                                    <input
                                        type="date"
                                        name="tax_invoice_date"
                                        value={form.tax_invoice_date || ""}
                                        onChange={handleChange}
                                        disabled={!isTaxEditable}
                                    />
                                </div>

                            </div>
                        </div>
                    )}

                    <div className="form-section">
                        <h3>Item Details</h3>

                        {isEditable && (
                            <button
                                type="button"
                                className="add-item-btn"
                                onClick={addItemRow}>
                                Add Item
                            </button>
                        )}

                        <div className="table-wrapper">
                            <table className="item-table">
                                <thead>
                                    <tr>
                                        <th>S.No</th>
                                        <th>Description</th>
                                        <th>UQC</th>
                                        <th>Quantity</th>
                                        <th>Rate (Rs.)</th>
                                        <th>Amount (Rs.)</th>
                                        <th>HSN Code</th>
                                        {taxationMode && (
                                            <>
                                                <th>GST Rate</th>
                                                <th>Item Rate</th>
                                                <th>Taxable Value</th>
                                                <th>GST Amount</th>
                                                <th>Total Amount</th>
                                            </>
                                        )}
                                        {canDeleteItems && <th>Delete</th>}
                                    </tr>
                                </thead>

                                <tbody>
                                    {items.map((item, index) => (
                                        <tr key={index}>
                                            <td>{index + 1}</td>

                                            <td>
                                                <input
                                                    name="description"
                                                    className={errors[`item_description_${index}`] ? "input-error" : ""}
                                                    value={item.description || ""}
                                                    onChange={(e) => handleItemChange(index, e)}
                                                    disabled={!isEditable} />
                                            </td>

                                            <td>
                                                <select
                                                    name="uqc_id"
                                                    className={errors[`item_uqc_${index}`] ? "input-error" : ""}
                                                    value={item.uqc_id || ""}
                                                    onChange={(e) => handleItemChange(index, e)}
                                                    disabled={!isEditable}>
                                                    <option value="">Select</option>
                                                    {uqcList.map(u => (
                                                        <option key={u.id} value={u.id}>
                                                            {u.uqc_code}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>

                                            <td>
                                                <input
                                                    name="quantity"
                                                    className={errors[`item_quantity_${index}`] ? "input-error" : ""}
                                                    value={item.quantity || ""}
                                                    onChange={(e) => handleItemChange(index, e)}
                                                    disabled={!isEditable} />
                                            </td>

                                            <td>
                                                <input
                                                    name="rate"
                                                    className={errors[`item_rate_${index}`] ? "input-error" : ""}
                                                    value={item.rate || ""}
                                                    onChange={(e) => handleItemChange(index, e)}
                                                    disabled={!isEditable} />
                                            </td>

                                            <td>
                                                <input
                                                    value={item.amount || ""}
                                                    disabled />
                                            </td>

                                            <td>
                                                <input
                                                    name="hsn_code"
                                                    className={errors[`item_hsn_${index}`] ? "input-error" : ""}
                                                    value={item.hsn_code || ""}
                                                    onChange={(e) => handleItemChange(index, e)}
                                                    disabled={!isEditable} />
                                            </td>

                                            {taxationMode && (
                                                <td>
                                                    <input
                                                        name="gst_rate"
                                                        value={isWithoutTax ? "0" : (item.gst_rate || "")}
                                                        onChange={(e) => handleItemChange(index, e)}
                                                        disabled={!isTaxEditable || isWithoutTax}
                                                    />
                                                </td>
                                            )}

                                            {taxationMode && (
                                                <>
                                                    <td><input value={item.item_rate || ""} disabled /></td>
                                                    <td><input value={item.taxable_value || ""} disabled /></td>
                                                    <td><input value={item.gst_amount || ""} disabled /></td>
                                                    <td><input value={item.total_amount || ""} disabled /></td>
                                                </>
                                            )}

                                            {canDeleteItems && (
                                                <td>
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteItemRow(index)}
                                                        className="delete-btn">
                                                        Delete
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="total-section">
                            <label>Total Amount</label>
                            <input value={totalAmount.toFixed(2)} disabled />
                        </div>
                    </div>

                    {taxationMode && !isWithoutTax && (
                        <div className="form-section">
                            <div className="grid-2">
                                <div className="form-group">
                                    <label>GST Type</label>
                                    <select
                                        name="gst_type"
                                        value={form.gst_type || ""}
                                        onChange={handleChange}
                                        disabled={!isTaxEditable}
                                    >
                                        <option value="">Select GST Type</option>
                                        <option value="IGST">IGST</option>
                                        <option value="CGST_SGST">CGST / SGST</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {taxationMode && !isWithoutTax && (

                        <div className="form-section">

                            <h3>GST Calculation</h3>

                            <table className="gst-table">
                                <thead>
                                    <tr>
                                        <th>GST Type</th>
                                        <th>GST Rate</th>
                                        <th>Amount</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {getGSTSummary().length === 0 ? (

                                        <tr>
                                            <td colSpan="3">No GST Data</td>
                                        </tr>

                                    ) : (

                                        getGSTSummary().map((gst, index) => {

                                            // IGST
                                            if (form.gst_type === "IGST") {
                                                return (
                                                    <tr key={`igst-${index}`}>
                                                        <td>IGST</td>
                                                        <td>{gst.rate}%</td>
                                                        <td>{gst.amount.toFixed(2)}</td>
                                                    </tr>
                                                );
                                            }

                                            // CGST + SGST
                                            if (form.gst_type === "CGST_SGST") {
                                                return (
                                                    <React.Fragment key={index}>
                                                        <tr>
                                                            <td>CGST</td>
                                                            <td>{gst.rate / 2}%</td>
                                                            <td>{(gst.amount / 2).toFixed(2)}</td>
                                                        </tr>

                                                        <tr>
                                                            <td>SGST</td>
                                                            <td>{gst.rate / 2}%</td>
                                                            <td>{(gst.amount / 2).toFixed(2)}</td>
                                                        </tr>
                                                    </React.Fragment>
                                                );
                                            }

                                            return null;

                                        })

                                    )}

                                </tbody>
                                <tfoot>
                                    <tr>
                                        <td colSpan="2"><b>Total GST</b></td>
                                        <td>
                                            {getGSTSummary()
                                                .reduce((sum, g) => sum + g.amount, 0)
                                                .toFixed(2)}
                                        </td>
                                    </tr>
                                </tfoot>
                            </table>

                        </div>

                    )}

                    <div className="form-section">
                        <h3>Document Upload</h3>

                        <div className="upload-wrapper">
                            <label className={`file-upload-box ${(!isUploadAllowed || faMode) ? "disabled-upload" : ""}`}>
                                <input
                                    type="file"
                                    multiple
                                    hidden
                                    onChange={handleFileChange}
                                    disabled={!isUploadAllowed || faMode} />
                                <span className="choose-btn">Choose File</span>
                                <span className="file-text">
                                    {selectedFiles.length > 0
                                        ? `${selectedFiles.length} file(s) selected`
                                        : "No file chosen"}
                                </span>
                            </label>
                        </div>

                        <div className="document-list">
                            {documents.length === 0 ? (
                                <p className="no-doc">No documents uploaded</p>
                            ) : (
                                documents.map(doc => (
                                    <div key={doc.id} className="document-item">
                                        <div className="doc-left">
                                            📄
                                            <span>{doc.file_name}</span>
                                        </div>

                                        <a
                                            href={`${API_URL}/asset/download/${doc.id}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="view-btn">
                                            View
                                        </a>
                                    </div>
                                ))
                            )}
                        </div>

                        {(faMode || taxationMode) && (
                            <div className="form-section">

                                <h3>FA Approval</h3>

                                <div className="upload-wrapper">
                                    <label className={`file-upload-box ${!faMode ? "disabled-upload" : ""}`}>

                                        <input
                                            type="file"
                                            multiple
                                            hidden
                                            onChange={handleFAFileChange}
                                            disabled={!faMode}
                                        />

                                        <span className="choose-btn">Choose File</span>

                                        <span className="file-text">
                                            {faSelectedFiles.length > 0
                                                ? `${faSelectedFiles.length} file(s) selected`
                                                : "No file chosen"}
                                        </span>

                                    </label>
                                </div>

                                <div className="document-list">

                                    {faDocuments.length === 0 ? (
                                        <p className="no-doc">No FA documents uploaded</p>
                                    ) : (

                                        faDocuments.map(doc => (

                                            <div key={doc.id} className="document-item">

                                                <div className="doc-left">
                                                    📄
                                                    <span>{doc.file_name}</span>
                                                </div>

                                                <a
                                                    href={`${API_URL}/asset/download/${doc.id}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="view-btn"
                                                >
                                                    View
                                                </a>

                                            </div>

                                        ))

                                    )}

                                </div>

                            </div>
                        )}

                        {taxationMode && (
                            <div className="form-section">

                                <h3>Tax Documents</h3>

                                <div className="upload-wrapper">
                                    <label className={`file-upload-box ${(isValidated || editData?.trans_status_id === 5) ? "disabled-upload" : ""}`}>

                                        <input
                                            type="file"
                                            multiple
                                            hidden
                                            onChange={handleTaxFileChange}
                                            disabled={isValidated || editData?.trans_status_id === 5}
                                        />

                                        <span className="choose-btn">Choose File</span>

                                        <span className="file-text">
                                            {taxSelectedFiles.length > 0
                                                ? `${taxSelectedFiles.length} file(s) selected`
                                                : "No file chosen"}
                                        </span>

                                    </label>
                                </div>

                                <div className="document-list">

                                    {taxDocuments.length === 0 ? (
                                        <p className="no-doc">No tax documents uploaded</p>
                                    ) : (

                                        taxDocuments.map(doc => (

                                            <div key={doc.id} className="document-item">

                                                <div className="doc-left">
                                                    📄
                                                    <span>{doc.file_name}</span>
                                                </div>

                                                <a
                                                    href={`${API_URL}/asset/download/${doc.id}`}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="view-btn"
                                                >
                                                    View
                                                </a>

                                            </div>

                                        ))

                                    )}

                                </div>

                            </div>
                        )}
                    </div>

                    {/* ================= UNIFIED COMMENT SECTION ================= */}
                    {/* ✅ Single comment box for ALL roles — requester, approver, FA, taxation */}
                    {/* Pre-filled from DB on load, saved on every action */}
                    <div className="form-section">
                        <h3>Comments</h3>

                        <div className="form-group full-width">
                            <textarea
                                value={approverComment}
                                onChange={(e) => setApproverComment(e.target.value)}
                                placeholder="Enter your comment..."
                                rows="3"
                                disabled={(isValidated && taxationMode) || (taxationMode && editData?.trans_status_id === 5)}
                            />
                        </div>
                    </div>

                    <div className="history-section">
                        <h3>Asset Lifecycle History</h3>

                        {history.length === 0 ? (
                            <div className="empty-history">
                                No activity yet
                            </div>
                        ) : (
                            <div className="timeline">
                                {history.map((h, index) => (
                                    <div key={index} className="timeline-item">

                                        {/* <div className="timeline-dot"></div> */}

                                        <div className="timeline-content">

                                            <div className="history-header">
                                                <span className="history-user">
                                                    {h.changed_by_username}
                                                </span>

                                                <span className="history-time">
                                                    {new Date(h.changed_at).toLocaleString()}
                                                </span>
                                            </div>

                                            <div
                                                className={`history-status ${h.new_status_name?.includes("InProgress")
                                                    ? "status-inprogress"
                                                    : h.new_status_name?.includes("Saved")
                                                        ? "status-saved"
                                                        : h.new_status_name?.includes("Rejected") ||
                                                            h.new_status_name?.includes("Referred")
                                                            ? "status-rejected"
                                                            : h.new_status_name?.includes("Approved")
                                                                ? "status-approved"
                                                                : ""
                                                    }`}
                                            >
                                                {(h.old_status_name || "New")} → {h.new_status_name}
                                            </div>

                                            {h.comment && (
                                                <div className="history-text">
                                                    {h.comment}
                                                </div>
                                            )}

                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="modal-actions">

                        {/* RM Approver Buttons */}
                        {approverMode && (
                            <div className="action-buttons-group">

                                <button
                                    className="approve-btn"
                                    onClick={() => handleStatusChange(2)}>
                                    Approve
                                </button>

                                <button
                                    className="refer-btn"
                                    onClick={() => handleStatusChange(10)}>
                                    Refer Back
                                </button>

                                <button
                                    className="reject-btn"
                                    onClick={() => handleStatusChange(7)}>
                                    Reject
                                </button>

                            </div>
                        )}

                        {/* FA Team Buttons */}
                        {faMode && (
                            <div className="action-buttons-group">

                                <button
                                    className="approve-btn"
                                    onClick={handleFAApprove}>
                                    Approve
                                </button>

                                <button
                                    className="refer-btn"
                                    onClick={() => handleStatusChange(11)}>
                                    Refer Back
                                </button>

                                <button
                                    className="reject-btn"
                                    onClick={handleFAReject}>
                                    Reject
                                </button>

                            </div>
                        )}

                        {taxationMode && editData?.trans_status_id !== 5 && (

                            <div className="action-buttons-group">

                                {/* ✅ SAVE */}
                                <button
                                    className="save-btn"
                                    disabled={isValidated}
                                    onClick={() => handleSave(4)}>
                                    Save
                                </button>

                                {/* ✅ VALIDATE */}
                                <button
                                    className="validate-btn"
                                    disabled={!isSaved || isValidated}
                                    title={!isSaved ? "Please Save first before Validating" : isValidated ? "Already validated" : ""}
                                    onClick={handleValidate}>
                                    {isValidated ? "Validated ✓" : "Validate"}
                                </button>

                                {/* ✅ APPROVE */}
                                <button
                                    className="approve-btn"
                                    disabled={!isValidated}
                                    title={!isValidated ? "Please Validate first" : ""}
                                    onClick={handleApprove}
                                >
                                    Approve
                                </button>

                                {/* ✅ REFER BACK */}
                                <button
                                    className="refer-btn"
                                    onClick={() => handleStatusChange(12)}>
                                    Refer Back
                                </button>

                            </div>

                        )}

                        {/* Requester Buttons */}
                        {!approverMode && isEditable && (
                            <div className="action-buttons-group">
                                <button
                                    className="save-btn"
                                    onClick={() => handleSave(6)}>
                                    Save
                                </button>

                                <button
                                    className="submit-btn"
                                    onClick={() => handleSave(1)}>
                                    Submit
                                </button>
                            </div>
                        )}

                        <button
                            className="cancel-btn"
                            onClick={onClose}>
                            Close
                        </button>

                    </div>

                </div>
            </div>
        </div>
    );
}
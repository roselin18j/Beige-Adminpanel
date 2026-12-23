
import { readableLabel } from "../labels";
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import RolePresetPicker from "./RolePresetPicker";
import { makeApiRequest } from "../../AxiosServices/apiCall";
import { toast } from "react-toastify";

// Initial values
const getEmptyValues = () => ({
  name: "",
  email: "",
  status: "ACTIVE",
  roleName: "",
  permissions: [],
});

// Handle Axios response and directly returned backend response
const getResponseBody = (response) => {
  if (response?.data?.status !== undefined) {
    return response.data;
  }

  return response;
};

// Extract only modules returned by backend
const normalizeModules = (response) => {
  const result = getResponseBody(response);

  if (result?.status !== true || !Array.isArray(result.data)) {
    console.error("Invalid modules response:", response);
    return [];
  }

  const modules = result.data.flatMap((item) => {
    if (typeof item === "string") {
      return [item];
    }

    if (item && typeof item === "object" && !Array.isArray(item)) {
      return Object.values(item).filter(
        (value) =>
          typeof value === "string" &&
          value.trim() !== ""
      );
    }

    return [];
  });

  return [...new Set(modules)];
};

// Extract admin object from backend response
const normalizeAdmin = (response) => {
  const result = getResponseBody(response);

  if (
    !result ||
    result.status === false ||
    result.success === false
  ) {
    throw new Error(
      result?.message || "Unable to fetch sub-admin details."
    );
  }

  const admin =
    result.admin ??
    result.data?.admin ??
    result.data ??
    result;

  if (
    !admin ||
    typeof admin !== "object" ||
    Array.isArray(admin) ||
    !admin._id
  ) {
    throw new Error("Sub-admin details not found.");
  }

  return admin;
};

// Validation
const validationSchema = Yup.object({
  name: Yup.string()
    .trim()
    .min(2, "Name must contain at least 2 characters.")
    .max(50, "Name cannot exceed 50 characters.")
    .required("Name is required."),

  email: Yup.string()
    .trim()
    .email("Enter a valid email address.")
    .max(100, "Email cannot exceed 100 characters.")
    .required("Email is required."),

  status: Yup.string()
    .oneOf(["ACTIVE", "INACTIVE"], "Select a valid status.")
    .required("Status is required."),

  permissions: Yup.array()
    .of(
      Yup.object({
        module: Yup.string().required("Module is required."),
        view: Yup.boolean(),
        edit: Yup.boolean(),
        create: Yup.boolean(),
        delete: Yup.boolean(),
        export: Yup.boolean(),
      })
    )
    .test(
      "at-least-one-module",
      "Please select at least one module permission.",
      (permissions) =>
        Array.isArray(permissions) &&
        permissions.some(
          (permission) => permission.view || permission.edit
        )
    ),
});

// Map existing admin permissions to backend modules
const mapAdminToForm = (admin, modules) => {
  const existingPermissions = Array.isArray(admin.permissions)
    ? admin.permissions
    : [];

  return {
    name: admin.name || "",
    email: admin.email || "",
    status: admin.status || "ACTIVE",
    roleName: admin.roleName || "",

    permissions: modules.map((module) => {

      const savedPermission = existingPermissions.find(
        (permission) => permission.module === module
      );

      const edit = Boolean(savedPermission?.edit);

      return {
        module,
        view: Boolean(savedPermission?.view || edit),
        edit,
        create: savedPermission?.create === true,
        delete: savedPermission?.delete === true,
        export: savedPermission?.export === true,
      };
    }),
  };
};

function EditSubAdmin() {
  const navigate = useNavigate();
  const location = useLocation();
  const { adminId } = useParams();

  const [initialValues, setInitialValues] = useState(getEmptyValues);
  const [modules, setModules] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pageError, setPageError] = useState("");

  console.log('initialValues--------------', initialValues)

  // Fetch modules and admin details
  useEffect(() => {
    let cancelled = false;

    const loadAdmin = async () => {
      if (!adminId) {
        setPageError("Invalid sub-admin ID.");
        setInitialLoading(false);
        return;
      }

      setInitialLoading(true);
      setPageError("");

      try {
        // 1. Fetch modules from backend
        const moduleResponse = await makeApiRequest({
          url: "/get-modules",
          method: "GET",
        });

        console.log("GET MODULES RESPONSE:", moduleResponse);

        const moduleList = normalizeModules(moduleResponse);

        console.log("NORMALIZED MODULES:", moduleList);

        if (!moduleList.length) {
          throw new Error(
            "No valid modules received from backend."
          );
        }

        if (cancelled) return;

        setModules(moduleList);

        // 2. Fetch selected admin
        const selectedAdmin = location.state?.admin;

        let admin;

        if (
          selectedAdmin &&
          String(selectedAdmin._id) === String(adminId)
        ) {
          admin = selectedAdmin;
        } else {
          const adminResponse = await makeApiRequest({
            url: `/get-admin/${adminId}`,
            method: "GET",
          });

          console.log("GET ADMIN RESPONSE:", adminResponse);

          admin = normalizeAdmin(adminResponse);
        }

        if (cancelled) return;

        // 3. Map admin details and saved permissions
        const formValues = mapAdminToForm(admin, moduleList);

        console.log("EDIT FORM VALUES:", formValues);

        setInitialValues(formValues);
      } catch (error) {
        if (!cancelled) {
          console.error("Load Edit Subadmin Error:", error);

          setPageError(
            error.response?.data?.message ||
            error.message ||
            "Unable to load sub-admin details."
          );
        }
      } finally {
        if (!cancelled) {
          setInitialLoading(false);
        }
      }
    };

    loadAdmin();

    return () => {
      cancelled = true;
    };
  }, [adminId, location.state]);

  // Formik
  const formik = useFormik({
    initialValues,
    enableReinitialize: true,
    validationSchema,

    onSubmit: async (values) => {
      if (!adminId) {
        toast.error("Invalid sub-admin ID.");
        return;
      }

      setSaving(true);
      setPageError("");

      try {
        // Send only selected permissions
        const payload = {
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          status: values.status,
          roleName: values.roleName,

          permissions: values.permissions
            .filter(
              (permission) =>
                permission.view || permission.edit
            )
            .map((permission) => ({
              module: permission.module,
              view: Boolean(permission.view || permission.edit),
              edit: Boolean(permission.edit),
              create: permission.create === true,
              delete: permission.delete === true,
              export: permission.export === true,
            })),
        };


        const response = await makeApiRequest({
          url: `/update-admin/${adminId}`,
          method: "PUT",
          data: payload,
        });

        const result = getResponseBody(response);

        if (
          result?.status === false ||
          result?.success === false
        ) {
          throw new Error(
            result.message || "Unable to update sub-admin."
          );
        }

        toast.success(
          result?.message || "Sub-admin updated successfully."
        );

        navigate("/view-subadmin", {
          replace: true,
          state: {
            success:
              result?.message || "Sub-admin updated successfully.",
          },
        });
      } catch (error) {
        console.error("Update Subadmin Error:", error);

        const message =
          error.response?.data?.message ||
          error.message ||
          "Unable to update sub-admin.";

        setPageError(message);
        toast.error(message);
      } finally {
        setSaving(false);
      }
    },
  });

  // Handle View/Edit permission changes
  const handlePermissionChange = (module, type, checked) => {
    const permissions = formik.values.permissions.filter((item) => item.module !== module);
    const previous = formik.values.permissions.find((item) => item.module === module);
    const updated = { ...previous, module, [type]: checked };
    if (checked) updated.view = true;
    if (type === "view" && !checked) {
      Object.assign(updated, { create: false, edit: false, delete: false, export: false });
    }
    permissions.push(updated);

    formik.setFieldValue("permissions", permissions);
    formik.setFieldTouched("permissions", true, false);
  };

  const fieldError = (field) =>
    formik.touched[field] && formik.errors[field];

  const permissionError =
    formik.submitCount > 0 &&
      typeof formik.errors.permissions === "string"
      ? formik.errors.permissions
      : "";

  // Loading screen
  if (initialLoading) {
    return (
      <div className="container-fluid py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>

        <p className="text-secondary mt-3">
          Loading sub-admin details...
        </p>
      </div>
    );
  }

  return (
    <div className="container-fluid bg-light min-vh-100 py-4">
      <div className="row justify-content-center">
        <div className="col-12 col-xl-9">

          {/* Header */}
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
              <h1 className="mb-1">Edit Sub Admin</h1>

              <p className="text-secondary mb-0">
                Update account details and module permissions.
              </p>
            </div>

            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => navigate("/view-subadmin")}
              disabled={saving}
            >
              Back to Sub Admins
            </button>
          </div>

          {pageError && (
            <div className="alert alert-danger" role="alert">
              {pageError}
            </div>
          )}

          <div className="card border-0 shadow-sm rounded-3">
            <div className="card-header bg-white border-bottom py-3 px-4">
              <h5 className="fw-semibold mb-0">
                Account Information
              </h5>
            </div>

            <div className="card-body p-4">
              <form onSubmit={formik.handleSubmit} noValidate>
                <div className="row g-4">

                  {/* Name */}
                  <div className="col-12 col-md-6">
                    <label htmlFor="name" className="form-label fw-semibold">
                      Full Name <span className="text-danger">*</span>
                    </label>

                    <input
                      id="name"
                      name="name"
                      type="text"
                      className={`form-control ${fieldError("name") ? "is-invalid" : ""
                        }`}
                      placeholder="Enter full name"
                      maxLength={50}
                      value={formik.values.name}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      disabled={saving}
                    />

                    {fieldError("name") && (
                      <div className="invalid-feedback">
                        {formik.errors.name}
                      </div>
                    )}
                  </div>

                  {/* Email */}
                  <div className="col-12 col-md-6">
                    <label htmlFor="email" className="form-label fw-semibold">
                      Email Address <span className="text-danger">*</span>
                    </label>

                    <input
                      id="email"
                      name="email"
                      type="email"
                      className={`form-control ${fieldError("email") ? "is-invalid" : ""
                        }`}
                      placeholder="Enter email address"
                      maxLength={100}
                      value={formik.values.email}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      disabled={saving}
                    />

                    {fieldError("email") && (
                      <div className="invalid-feedback">
                        {formik.errors.email}
                      </div>
                    )}
                  </div>

                  {/* Status */}
                  <div className="col-12 col-md-6">
                    <label htmlFor="status" className="form-label fw-semibold">
                      Account Status <span className="text-danger">*</span>
                    </label>

                    <select
                      id="status"
                      name="status"
                      className={`form-select ${fieldError("status") ? "is-invalid" : ""
                        }`}
                      value={formik.values.status}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      disabled={saving}
                    >
                      <option value="ACTIVE">Active</option>
                      <option value="INACTIVE">Inactive</option>
                    </select>

                    {fieldError("status") && (
                      <div className="invalid-feedback">
                        {formik.errors.status}
                      </div>
                    )}
                  </div>

                  <RolePresetPicker value={formik.values.roleName} onApply={(roleName, preset) => {
                    formik.setFieldValue("roleName", roleName);
                    if (!preset) return;
                    // The edit grid lists every module; modules outside the role are cleared.
                    formik.setFieldValue("permissions", formik.values.permissions.map(({ module }) =>
                      preset.find((permission) => permission.module === module)
                        || { module, view: false, create: false, edit: false, delete: false, export: false }));
                  }} />

                  {/* Module Permissions */}
                  <div className="col-12">
                    <hr />

                    <h5 className="fw-semibold mb-1">
                      Module Permissions
                    </h5>

                    <p className="text-secondary small mb-3">
                      Edit permission automatically includes View permission.
                    </p>

                    <div className="table-responsive border rounded-3">
                      <table className="table table-hover table-bordered align-middle mb-0">
                        <thead className="table-light">
                          <tr>
                            <th className="py-3">Module</th>
                            <th className="text-center py-3" style={{ width: "120px" }}>
                              View
                            </th>
                            <th className="text-center py-3" style={{ width: "120px" }}>
                              Edit
                            </th>
                            <th className="text-center">Create</th>
                            <th className="text-center">Delete</th>
                            <th className="text-center">Export</th>
                          </tr>
                        </thead>

                        <tbody>
                          {modules.length > 0 ? (
                            modules.map((module) => {
                              const permission =
                                formik.values.permissions.find(
                                  (item) => item.module === module
                                );

                              return (
                                <tr key={module}>
                                  <td className="fw-semibold">
                                    {readableLabel(module)}
                                  </td>

                                  <td className="text-center">
                                    <input
                                      type="checkbox"
                                      className="form-check-input"
                                      aria-label={`${readableLabel(module)} view permission`}
                                      checked={Boolean(permission?.view)}
                                      onChange={(event) =>
                                        handlePermissionChange(
                                          module,
                                          "view",
                                          event.target.checked
                                        )
                                      }
                                      disabled={saving}
                                    />
                                  </td>

                                  <td className="text-center">
                                    <input
                                      type="checkbox"
                                      className="form-check-input"
                                      aria-label={`${readableLabel(module)} edit permission`}
                                      checked={Boolean(permission?.edit)}
                                      onChange={(event) =>
                                        handlePermissionChange(
                                          module,
                                          "edit",
                                          event.target.checked
                                        )
                                      }
                                      disabled={saving}
                                    />
                                  </td>
                                  {["create", "delete", "export"].map((action) => (
                                    <td key={action} className="text-center">
                                      <input
                                        type="checkbox"
                                        className="form-check-input"
                                        aria-label={`${readableLabel(module)} ${action} permission`}
                                        checked={permission?.[action] === true}
                                        disabled={saving}
                                        onChange={(event) => handlePermissionChange(module, action, event.target.checked)}
                                      />
                                    </td>
                                  ))}
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan="6" className="text-center py-3">
                                No modules available.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {permissionError && (
                      <div className="text-danger small mt-2">
                        {permissionError}
                      </div>
                    )}
                  </div>

                  {/* Buttons */}
                  <div className="col-12">
                    <div className="d-flex justify-content-end flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        className="btn btn-light border px-4"
                        onClick={() => navigate("/view-subadmin")}
                        disabled={saving}
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        className="btn btn-primary px-4"
                        disabled={saving || modules.length === 0}
                      >
                        {saving ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2" />
                            Updating...
                          </>
                        ) : (
                          "Update Sub Admin"
                        )}
                      </button>
                    </div>
                  </div>

                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EditSubAdmin;

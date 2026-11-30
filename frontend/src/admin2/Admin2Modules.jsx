import { useEffect, useState } from "react";
import { Badge, PageHead } from "./Admin2Layout";
import API from "../services/api";
import { Download, FileText, Plus, Search, Trash2, Upload } from "lucide-react";

const CLASS_CHOICES = [
  { value: "", label: "All Groups / General" },
  { value: "ClassA", label: "Group A" },
  { value: "ClassB", label: "Group B" },
  { value: "ClassC", label: "Group C" },
  { value: "ClassD", label: "Group D" },
  { value: "ClassE", label: "Group E" },
];

const RAW_GROUP_TO_LABEL = {
  ClassA: "Group A",
  ClassB: "Group B",
  ClassC: "Group C",
  ClassD: "Group D",
  ClassE: "Group E",
};

const ALLOWED_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".ppt",
  ".pptx",
  ".xls",
  ".xlsx",
  ".txt",
  ".png",
  ".jpg",
  ".jpeg",
];
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

export default function Admin2Modules() {
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filterClass, setFilterClass] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [downloadingId, setDownloadingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const [form, setForm] = useState({
    title: "",
    description: "",
    target_class: "",
    file: null,
  });

  const loadModules = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      if (filterClass) params.target_class = filterClass;
      if (search.trim()) params.search = search.trim();

      const response = await API.get("/admin2/modules/", { params });
      setModules(response.data.modules || []);
    } catch (err) {
      setError(err?.response?.data?.detail || "Unable to load assignment module library.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadModules();
  }, [filterClass]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadModules();
  };

  const openUploadModal = () => {
    setForm({
      title: "",
      description: "",
      target_class: "",
      file: null,
    });
    setUploadError("");
    setModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (!file) {
      setForm((f) => ({ ...f, file: null }));
      return;
    }

    const name = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => name.endsWith(ext));
    if (!hasValidExt) {
      setUploadError(
        "Unsupported file type. Allowed: PDF, DOC, DOCX, PPT, PPTX, XLS, XLSX, TXT, PNG, JPG, JPEG."
      );
      e.target.value = "";
      setForm((f) => ({ ...f, file: null }));
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError(
        `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 10 MB limit.`
      );
      e.target.value = "";
      setForm((f) => ({ ...f, file: null }));
      return;
    }

    setUploadError("");
    setForm((f) => ({
      ...f,
      file,
      // Auto-suggest title if empty
      title: f.title.trim() ? f.title : file.name.replace(/\.[^/.]+$/, ""),
    }));
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setUploadError("Please provide a module title.");
      return;
    }
    if (!form.file) {
      setUploadError("Please select a document or module file to upload.");
      return;
    }

    setSubmitting(true);
    setUploadError("");

    try {
      const data = new FormData();
      data.append("title", form.title.trim());
      if (form.description.trim()) data.append("description", form.description.trim());
      if (form.target_class) data.append("target_class", form.target_class);
      data.append("file", form.file);

      await API.post("/admin2/modules/", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setModalOpen(false);
      await loadModules();
    } catch (err) {
      const data = err?.response?.data;
      const detail =
        data?.detail ||
        data?.file?.[0] ||
        data?.title?.[0] ||
        "Failed to upload module. Please check file format and size.";
      setUploadError(detail);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async (module) => {
    setDownloadingId(module.id);
    try {
      const response = await API.get(`/admin2/modules/${module.id}/download/`, {
        responseType: "blob",
      });

      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = module.filename || `module_${module.id}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert("Unable to download module file. Please verify permissions or try again.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Are you sure you want to remove "${title}" from the module library?`)) {
      return;
    }
    setDeletingId(id);
    try {
      await API.delete(`/admin2/modules/${id}/`);
      setModules((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      alert(err?.response?.data?.detail || "Unable to remove this module.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <PageHead
        title="Assignment Module Library"
        subtitle="Reusable teaching documents, syllabus materials, and worksheets for volunteer duty assignments"
      />

      <div className="a2-overview-stats a2-panel" style={{ marginBottom: 16 }}>
        <div className="a2-stat">
          <strong>{modules.length}</strong>
          <span>Available Modules</span>
        </div>
        <div className="a2-stat">
          <strong className="a2-green-num">
            {formatBytes(modules.reduce((acc, m) => acc + (m.file_size || 0), 0))}
          </strong>
          <span>Total Storage</span>
        </div>
        <div className="a2-stat">
          <strong>10 MB</strong>
          <span>Max File Limit</span>
        </div>
      </div>

      <section className="a2-panel" style={{ marginBottom: 16 }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <form
            onSubmit={handleSearchSubmit}
            style={{ display: "flex", gap: 8, alignItems: "center", flex: "1 1 300px" }}
          >
            <div style={{ position: "relative", flex: 1 }}>
              <input
                type="text"
                placeholder="Search modules by title, filename or notes…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ width: "100%", paddingLeft: 32 }}
              />
              <Search
                className="h-4 w-4"
                style={{
                  position: "absolute",
                  left: 10,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--a2-muted)",
                }}
              />
            </div>
            <button type="submit" className="a2-button small secondary">
              Search
            </button>
          </form>

          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              style={{ minWidth: 150 }}
            >
              {CLASS_CHOICES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <button type="button" className="a2-button small" onClick={openUploadModal}>
              <Plus className="h-4 w-4 mr-1 inline" /> Upload Module
            </button>
          </div>
        </div>
      </section>

      {error && <p className="a2-note" style={{ color: "#b3261e" }}>{error}</p>}

      <section className="a2-panel">
        {loading && <p>Loading modules…</p>}

        {!loading && (
          <div className="a2-table-wrap">
            <table className="a2-table">
              <thead>
                <tr>
                  <th>Module</th>
                  <th>Target Group</th>
                  <th>Subject</th>
                  <th>File Details</th>
                  <th>Uploaded</th>
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {modules.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <FileText className="h-5 w-5 text-emerald-700 shrink-0" />
                        <div>
                          <strong>{m.title}</strong>
                          {m.description && (
                            <p style={{ margin: "2px 0 0", fontSize: "0.85em", color: "var(--a2-muted)" }}>
                              {m.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge tone={m.target_class ? "green" : ""}>
                        {RAW_GROUP_TO_LABEL[m.target_class] || m.target_class_display || "All Groups"}
                      </Badge>
                    </td>
                    <td>{m.subject_name || "General"}</td>
                    <td>
                      <span style={{ fontSize: "0.9em", fontWeight: 600 }}>{m.filename}</span>
                      <br />
                      <small style={{ color: "var(--a2-muted)" }}>{formatBytes(m.file_size)}</small>
                    </td>
                    <td>
                      <small>
                        {String(m.created_at || "").slice(0, 10)}
                        <br />
                        <span style={{ color: "var(--a2-muted)" }}>by {m.created_by_username || "Admin 2"}</span>
                      </small>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <div className="a2-actions" style={{ justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          className="a2-button small secondary"
                          disabled={downloadingId === m.id}
                          onClick={() => handleDownload(m)}
                          title="Download module file securely"
                        >
                          <Download className="h-3.5 w-3.5 inline mr-1" />
                          {downloadingId === m.id ? "Downloading…" : "Download"}
                        </button>
                        <button
                          type="button"
                          className="a2-button small danger"
                          disabled={deletingId === m.id}
                          onClick={() => handleDelete(m.id, m.title)}
                          title="Remove from library"
                        >
                          <Trash2 className="h-3.5 w-3.5 inline" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && modules.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px 20px" }}>
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <h4 style={{ margin: "0 0 8px", color: "#111827" }}>No Modules Found</h4>
            <p style={{ margin: "0 0 16px", color: "var(--a2-muted)", fontSize: "0.95em" }}>
              Upload teaching notes, guides or worksheets to attach them directly when assigning volunteers.
            </p>
            <button type="button" className="a2-button small" onClick={openUploadModal}>
              <Upload className="h-4 w-4 mr-1 inline" /> Upload First Module
            </button>
          </div>
        )}
      </section>

      {/* Upload Modal */}
      {modalOpen && (
        <div className="a2-modal-overlay" role="dialog" aria-modal="true">
          <div className="a2-modal">
            <div className="a2-modal-head">
              <h3>Upload Teaching / Assignment Module</h3>
              <button
                type="button"
                className="a2-overview-close"
                onClick={() => setModalOpen(false)}
              >
                ×
              </button>
            </div>
            <form className="a2-modal-body" onSubmit={handleUploadSubmit}>
              <label>
                Module Title *
                <input
                  type="text"
                  required
                  placeholder="e.g., Mathematics - Grade 5 Fractions & Decimals"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                />
              </label>

              <label>
                Target Group / Class
                <select
                  value={form.target_class}
                  onChange={(e) => setForm({ ...form, target_class: e.target.value })}
                >
                  {CLASS_CHOICES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Description / Teaching Instructions (Optional)
                <textarea
                  rows={3}
                  placeholder="Brief summary of what this module covers and teaching objectives…"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </label>

              <label>
                Module File * (PDF, DOCX, PPTX, XLS, TXT, PNG, JPG — Max 10 MB)
                <input
                  type="file"
                  required
                  accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg"
                  onChange={handleFileChange}
                />
              </label>

              {uploadError && (
                <p style={{ color: "#b3261e", margin: "4px 0", fontSize: "0.9em" }}>
                  {uploadError}
                </p>
              )}

              <div className="a2-modal-actions">
                <button
                  type="button"
                  className="a2-button small secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="a2-button small" disabled={submitting}>
                  {submitting ? "Uploading…" : "Upload to Library"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

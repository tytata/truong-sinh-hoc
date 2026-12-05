import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import axios from "axios";
import Navbar from "../components/Navbar";
import { authHeaders } from "../api/api";

const API_URL = "/converter-api/api";

const errorMessage = (error) =>
  error.response?.data?.error || "Không thể hoàn tất yêu cầu. Hãy thử lại.";

const EnrollmentConverter = () => {
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [templateFile, setTemplateFile] = useState(null);
  const [responseFile, setResponseFile] = useState(null);
  const [imageFiles, setImageFiles] = useState([]);
  const [imageZip, setImageZip] = useState(null);
  const [job, setJob] = useState(null);
  const [error, setError] = useState("");
  const [loadingTemplates, setLoadingTemplates] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const jobId = job?.id;
  const jobStatus = job?.status;

  const loadTemplates = async () => {
    setLoadingTemplates(true);
    try {
      const response = await axios.get(`${API_URL}/templates`, {
        headers: authHeaders(),
      });
      setTemplates(response.data.templates);
      setSelectedTemplate((current) =>
        response.data.templates.some((item) => item.id === current)
          ? current
          : response.data.templates[0]?.id || "",
      );
      setError("");
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoadingTemplates(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  useEffect(() => {
    if (!jobId || !["queued", "processing"].includes(jobStatus)) {
      return undefined;
    }

    let active = true;
    const timer = window.setInterval(async () => {
      try {
        const response = await axios.get(`${API_URL}/jobs/${jobId}`, {
          headers: authHeaders(),
        });
        if (active) {
          setJob(response.data.job);
        }
      } catch (requestError) {
        if (active) {
          setError(errorMessage(requestError));
        }
      }
    }, 2000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [jobId, jobStatus]);

  const handleTemplateUpload = async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (!templateFile) {
      setError("Hãy chọn workbook template .xlsx.");
      return;
    }

    const formData = new FormData();
    formData.append("template_file", templateFile);
    setSubmitting(true);
    setError("");
    try {
      await axios.post(`${API_URL}/templates`, formData, {
        headers: authHeaders(),
      });
      setTemplateFile(null);
      form.reset();
      await loadTemplates();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleTemplateDelete = async (templateId) => {
    setError("");
    try {
      await axios.delete(`${API_URL}/templates/${templateId}`, {
        headers: authHeaders(),
      });
      await loadTemplates();
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const handleJobCreate = async (event) => {
    event.preventDefault();
    if (!selectedTemplate || !responseFile) {
      setError("Hãy chọn template và workbook phản hồi.");
      return;
    }

    const formData = new FormData();
    formData.append("template_id", selectedTemplate);
    formData.append("response_file", responseFile);
    imageFiles.forEach((file) => {
      formData.append("images", file, file.webkitRelativePath || file.name);
    });
    if (imageZip) {
      formData.append("images_zip", imageZip);
    }

    setSubmitting(true);
    setError("");
    setJob(null);
    try {
      const response = await axios.post(`${API_URL}/jobs`, formData, {
        headers: authHeaders(),
      });
      setJob(response.data);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerate = async () => {
    if (!job) return;
    setSubmitting(true);
    setError("");
    try {
      const response = await axios.post(
        `${API_URL}/jobs/${job.id}/generate`,
        null,
        { headers: authHeaders() },
      );
      setJob(response.data.job);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownload = async () => {
    if (!job) return;
    setError("");
    try {
      const response = await axios.get(
        `${API_URL}/jobs/${job.id}/download`,
        {
          headers: authHeaders(),
          responseType: "blob",
        },
      );
      const objectUrl = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = job.output_name || `workbook-${job.courseId}.xlsx`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  return (
    <Box>
      <Navbar />
      <Box sx={{ maxWidth: 900, mx: "auto", px: 2, py: 12 }}>
        <Stack spacing={3}>
          <Typography variant="h4">Chuyển workbook học viên</Typography>
          {error && <Alert severity="error">{error}</Alert>}

          <Paper component="section" sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Typography variant="h6">Thư viện template</Typography>
              <Box component="form" onSubmit={handleTemplateUpload}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <Button component="label" variant="outlined">
                    Chọn template .xlsx
                    <input
                      hidden
                      type="file"
                      accept=".xlsx"
                      onChange={(event) =>
                        setTemplateFile(event.target.files?.[0] || null)
                      }
                    />
                  </Button>
                  <Typography sx={{ alignSelf: "center" }}>
                    {templateFile?.name || "Chưa chọn tệp"}
                  </Typography>
                  <Button type="submit" disabled={submitting || !templateFile}>
                    Tải template
                  </Button>
                </Stack>
              </Box>

              {loadingTemplates ? (
                <CircularProgress size={24} />
              ) : templates.length ? (
                <Stack spacing={1}>
                  {templates.map((template) => (
                    <Stack
                      key={template.id}
                      direction={{ xs: "column", sm: "row" }}
                      justifyContent="space-between"
                      alignItems={{ sm: "center" }}
                      spacing={1}
                    >
                      <Typography>
                        {template.filename} · {template.size_label}
                      </Typography>
                      <Button
                        color="error"
                        onClick={() => handleTemplateDelete(template.id)}
                      >
                        Xóa
                      </Button>
                    </Stack>
                  ))}
                </Stack>
              ) : (
                <Typography>Chưa có template trong thư viện.</Typography>
              )}
            </Stack>
          </Paper>

          <Paper component="form" onSubmit={handleJobCreate} sx={{ p: 3 }}>
            <Stack spacing={2}>
              <Typography variant="h6">Tạo workbook</Typography>
              <TextField
                select
                label="Template"
                value={selectedTemplate}
                onChange={(event) => setSelectedTemplate(event.target.value)}
                disabled={!templates.length}
                required
              >
                {templates.map((template) => (
                  <MenuItem key={template.id} value={template.id}>
                    {template.filename}
                  </MenuItem>
                ))}
              </TextField>
              <Button component="label" variant="outlined">
                Chọn workbook phản hồi .xlsx
                <input
                  hidden
                  type="file"
                  accept=".xlsx"
                  onChange={(event) =>
                    setResponseFile(event.target.files?.[0] || null)
                  }
                />
              </Button>
              <Typography>{responseFile?.name || "Chưa chọn tệp"}</Typography>
              <Button component="label" variant="outlined">
                Chọn ảnh (nhiều tệp)
                <input
                  hidden
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(event) => {
                    setImageFiles(Array.from(event.target.files || []));
                    setImageZip(null);
                  }}
                />
              </Button>
              <Typography>Đã chọn {imageFiles.length} ảnh</Typography>
              <Button component="label" variant="outlined">
                Hoặc chọn ZIP ảnh
                <input
                  hidden
                  type="file"
                  accept=".zip"
                  onChange={(event) => {
                    setImageZip(event.target.files?.[0] || null);
                    setImageFiles([]);
                  }}
                />
              </Button>
              <Typography>{imageZip?.name || "Chưa chọn ZIP"}</Typography>
              <Button
                type="submit"
                variant="contained"
                disabled={submitting || !templates.length}
              >
                Kiểm tra đầu vào
              </Button>
            </Stack>
          </Paper>

          {job && (
            <Paper component="section" sx={{ p: 3 }}>
              <Stack spacing={2}>
                <Typography variant="h6">Tác vụ {job.courseId}</Typography>
                <Typography>
                  Trạng thái: {job.status} · {job.studentCount} học viên ·{" "}
                  {job.imageCount} ảnh
                </Typography>
                {job.warnings?.map((warning) => (
                  <Alert key={warning} severity="warning">
                    {warning}
                  </Alert>
                ))}
                {job.error_message && (
                  <Alert severity="error">{job.error_message}</Alert>
                )}
                {job.status === "ready" && (
                  <Button
                    variant="contained"
                    onClick={handleGenerate}
                    disabled={submitting}
                  >
                    Tạo workbook
                  </Button>
                )}
                {["queued", "processing"].includes(job.status) && (
                  <CircularProgress size={24} />
                )}
                {job.status === "completed" && (
                  <Button variant="contained" onClick={handleDownload}>
                    Tải workbook kết quả
                  </Button>
                )}
              </Stack>
            </Paper>
          )}
        </Stack>
      </Box>
    </Box>
  );
};

export default EnrollmentConverter;

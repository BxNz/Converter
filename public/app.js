const $ = (id) => document.getElementById(id);
const tabs = document.querySelectorAll(".tab");
const panels = { website: $("website-panel"), webp: $("webp-panel") };
const loading = $("loading"), errorBox = $("error"), result = $("result");
let selectedFile = null;
let currentUrl = null;

tabs.forEach(tab => tab.addEventListener("click", () => {
  tabs.forEach(t => { t.classList.toggle("active", t === tab); t.setAttribute("aria-selected", String(t === tab)); });
  Object.entries(panels).forEach(([key, panel]) => panel.classList.toggle("active", key === tab.dataset.tab));
  hideMessages();
}));

function hideMessages() {
  errorBox.classList.add("hidden");
  result.classList.add("hidden");
}
function showError(message) {
  errorBox.textContent = message;
  errorBox.classList.remove("hidden");
}
function setLoading(value) {
  loading.classList.toggle("hidden", !value);
  $("capture-btn").disabled = value;
}
function showResult(blob, filename, caption) {
  if (currentUrl) URL.revokeObjectURL(currentUrl);
  currentUrl = URL.createObjectURL(blob);
  $("result-image").src = currentUrl;
  $("download-result").href = currentUrl;
  $("download-result").download = filename;
  $("result-caption").textContent = caption;
  result.classList.remove("hidden");
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

$("url-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  hideMessages();
  const url = $("website-url").value.trim();
  setLoading(true);
  try {
    const response = await fetch("/api/screenshot", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url,
        width: Number($("width").value),
        fullPage: $("full-page").checked
      })
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "ไม่สามารถจับภาพเว็บไซต์ได้");
    }
    const blob = await response.blob();
    const hostname = new URL(url).hostname.replace(/[^a-z0-9.-]/gi, "_");
    showResult(blob, `${hostname}.png`, `ภาพจาก ${url}`);
  } catch (error) {
    showError(error.message || "เกิดข้อผิดพลาด กรุณาลองใหม่");
  } finally {
    setLoading(false);
  }
});

const dropzone = $("dropzone");
$("webp-file").addEventListener("change", e => loadFile(e.target.files[0]));
["dragenter", "dragover"].forEach(type => dropzone.addEventListener(type, e => {
  e.preventDefault(); dropzone.style.borderColor = "#536dfe";
}));
["dragleave", "drop"].forEach(type => dropzone.addEventListener(type, e => {
  e.preventDefault(); dropzone.style.borderColor = "";
}));
dropzone.addEventListener("drop", e => loadFile(e.dataTransfer.files[0]));

function loadFile(file) {
  hideMessages();
  if (!file) return;
  if (!file.type.includes("webp") && !file.name.toLowerCase().endsWith(".webp")) {
    showError("กรุณาเลือกไฟล์ .webp เท่านั้น");
    return;
  }
  selectedFile = file;
  $("webp-image").src = URL.createObjectURL(file);
  $("file-name").textContent = file.name;
  $("file-size").textContent = `${(file.size / 1024).toFixed(1)} KB`;
  dropzone.classList.add("hidden");
  $("webp-preview").classList.remove("hidden");
}
$("remove-file").addEventListener("click", () => {
  selectedFile = null;
  $("webp-file").value = "";
  $("webp-preview").classList.add("hidden");
  dropzone.classList.remove("hidden");
  hideMessages();
});
$("convert-webp").addEventListener("click", async () => {
  if (!selectedFile) return;
  hideMessages();
  try {
    const bitmap = await createImageBitmap(selectedFile);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("แปลงไฟล์ไม่สำเร็จ");
    const filename = selectedFile.name.replace(/\.webp$/i, "") + ".png";
    showResult(blob, filename, `${bitmap.width} × ${bitmap.height} px`);
  } catch {
    showError("ไม่สามารถอ่านไฟล์นี้ได้ กรุณาลองใช้ไฟล์ WEBP อื่น");
  }
});

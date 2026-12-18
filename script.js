'use strict';

const TEMPLATE_PATH = 'certificate-template.png';
const CANVAS_WIDTH = 2048;
const CANVAS_HEIGHT = 1448;

// The recipient name is centered in the name area of the supplied certificate.
// Change NAME_CENTER_X / NAME_CENTER_Y only if you replace the template image.
const NAME_CENTER_X = 1024;
const NAME_CENTER_Y = 612;
const MAX_NAME_WIDTH = 1120;
const START_FONT_SIZE = 150;
const MIN_FONT_SIZE = 58;
const NAME_COLOR = '#c99a18';

const canvas = document.getElementById('certificateCanvas');
const ctx = canvas.getContext('2d');
const form = document.getElementById('certificateForm');
const nameInput = document.getElementById('fullName');
const courseSelect = document.getElementById('course');
const fontSelect = document.getElementById('fontFamily');
const pngButton = document.getElementById('downloadPng');
const pdfButton = document.getElementById('downloadPdf');
const statusText = document.getElementById('status');
const template = new Image();
let templateReady = false;
let certificateReady = false;

function setStatus(message) {
  statusText.textContent = message;
}

function drawTemplate() {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.drawImage(template, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

function fitFontSize(name, family) {
  let size = START_FONT_SIZE;
  while (size > MIN_FONT_SIZE) {
    ctx.font = `${size}px "${family}", cursive`;
    if (ctx.measureText(name).width <= MAX_NAME_WIDTH) break;
    size -= 2;
  }
  return size;
}

async function renderCertificate() {
  if (!templateReady) {
    setStatus('The certificate template is still loading. Please wait.');
    return false;
  }
  const name = nameInput.value.trim().replace(/\s+/g, ' ');
  if (!name) {
    setStatus('Please enter the recipient name.');
    nameInput.focus();
    return false;
  }
  if (!courseSelect.value) {
    setStatus('Please select a course.');
    courseSelect.focus();
    return false;
  }

  const family = fontSelect.value;
  if (document.fonts && document.fonts.load) {
    try { await document.fonts.load(`150px "${family}"`); } catch (_) { /* use fallback */ }
  }
  drawTemplate();
  const size = fitFontSize(name, family);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${size}px "${family}", cursive`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.2, size / 85);
  ctx.strokeStyle = '#76540b';
  ctx.fillStyle = NAME_COLOR;
  ctx.strokeText(name, NAME_CENTER_X, NAME_CENTER_Y, MAX_NAME_WIDTH);
  ctx.fillText(name, NAME_CENTER_X, NAME_CENTER_Y, MAX_NAME_WIDTH);
  ctx.restore();

  certificateReady = true;
  pngButton.disabled = false;
  pdfButton.disabled = false;
  setStatus('Certificate preview updated. Your course selection is not printed on this template.');
  return true;
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await renderCertificate();
});

fontSelect.addEventListener('change', () => {
  if (certificateReady) renderCertificate();
});

pngButton.addEventListener('click', () => {
  if (!certificateReady) return;
  const link = document.createElement('a');
  link.download = `${safeFileName(nameInput.value)}-certificate.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  setStatus('PNG certificate downloaded.');
});

pdfButton.addEventListener('click', () => {
  if (!certificateReady) return;
  if (!window.jspdf || !window.jspdf.jsPDF) {
    setStatus('PDF library could not load. Check your internet connection and refresh the page.');
    return;
  }
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4', compress: true });
  const imageData = canvas.toDataURL('image/png');
  pdf.addImage(imageData, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
  pdf.save(`${safeFileName(nameInput.value)}-certificate.pdf`);
  setStatus('PDF certificate downloaded.');
});

function safeFileName(value) {
  return (value.trim() || 'recipient').normalize('NFKD').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'recipient';
}

template.onload = () => {
  templateReady = true;
  drawTemplate();
  setStatus('Template loaded. Enter a name and select a course to begin.');
};
template.onerror = () => {
  setStatus('Could not load certificate-template.png. Keep it in the same folder as index.html.');
};
template.src = TEMPLATE_PATH;

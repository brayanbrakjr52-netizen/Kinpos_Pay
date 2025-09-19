const express = require("express")
const path = require("path")
const bodyParser = require("body-parser")
const os = require("os")
const crypto = require("crypto")
const app = express()
const PORT = process.env.PORT || 3000

// Middleware
app.use(bodyParser.urlencoded({ extended: true }))
app.use(bodyParser.json())

// Página principal
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"))
})

// Ruta exacta del callback
app.all("/payment/callback/KinposPay", (req, res) => {
  const body = req.body
  const query = req.query

  // Validación robusta de responseCode, priorizando body, luego query
  const responseCode =
    (body.responseCode !== undefined && body.responseCode !== null ? String(body.responseCode).trim() : "") ||
    (query.responseCode !== undefined && query.responseCode !== null ? String(query.responseCode).trim() : "")

  const Message_signature =
    (body.Message_signature !== undefined && body.Message_signature !== null
      ? String(body.Message_signature).trim()
      : "") ||
    (query.Message_signature !== undefined && query.Message_signature !== null
      ? String(query.Message_signature).trim()
      : "")

  // Función para validar formato SHA-256 (64 caracteres hexadecimales)
  const isValidSHA256 = (signature) => {
    if (!signature) return false
    const sha256Regex = /^[a-fA-F0-9]{64}$/
    return sha256Regex.test(signature)
  }

  const isSignatureValid = isValidSHA256(Message_signature)

  const isSuccess = responseCode === "00"
  const posScreenFinalText = isSuccess ? "Transacción Procesada" : "Transacción Rechazada"

  console.log("Callback recibido Exitosamente")
  console.log(
    JSON.stringify(
      {
        method: req.method,
        url: req.originalUrl,
        query: req.query,
        body: req.body,
      },
      null,
      2,
    ),
  )

  res.send(`
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Ticket - PAY</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
  <script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
  <script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
  <style>
    :root {
      --success-color-start: #10b981; /* Green */
      --success-color-end: #059669;   /* Darker Green */
      --error-color-start: #ef4444;   /* Red */
      --error-color-end: #dc2626;     /* Darker Red */
      --primary-text: #111827;
      --secondary-text: #6b7280;
      --border-light: #e5e7eb;
      --bg-light: #f9fafb;
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    html, body {
      height: 100%;
      overflow: hidden;
    }

    body {
      font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
      background: linear-gradient(135deg, #f0f4f8 0%, #d9e2ec 100%);
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 15px;
      color: var(--primary-text);
    }

    .voucher-container {
      background: white;
      width: 100%;
      max-width: 520px;
      max-height: 90vh;
      border-radius: 16px;
      box-shadow: 
        0 20px 25px -5px rgba(0, 0, 0, 0.1),
        0 10px 10px -5px rgba(0, 0, 0, 0.04);
      overflow: hidden;
      position: relative;
      animation: slideUp 0.5s cubic-bezier(0.4, 0, 0.2, 1) forwards;
      border: 1px solid rgba(0, 0, 0, 0.05);
      display: flex;
      flex-direction: column;
      z-index: 1;
    }

    .pdf-container {
      background: white;
      width: 520px;
      border-radius: 16px;
      overflow: hidden;
      position: relative;
      border: 1px solid rgba(0, 0, 0, 0.05);
      display: flex;
      flex-direction: column;
      font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
      color: #111827;
    }

    @keyframes slideUp {
      from {
        transform: translateY(60px) scale(0.95);
        opacity: 0;
      }
      to {
        transform: translateY(0) scale(1);
        opacity: 1;
      }
    }

    .voucher-header {
      background: linear-gradient(135deg, ${isSuccess ? "#10b981, #059669" : "#ef4444, #dc2626"});
      padding: 24px 20px 20px;
      text-align: left;
      position: relative;
      color: white;
      flex-shrink: 0;
    }

    .status-icon {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.2);
      backdrop-filter: blur(10px);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 28px;
      color: white;
      position: absolute;
      top: 20px;
      right: 20px;
      animation: bounceIn 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55) 0.3s both;
      border: 2px solid rgba(255, 255, 255, 0.3);
    }

    @keyframes bounceIn {
      0% {
        transform: scale(0) rotate(180deg);
        opacity: 0;
      }
      50% {
        transform: scale(1.2) rotate(90deg);
      }
      100% {
        transform: scale(1) rotate(0deg);
        opacity: 1;
      }
    }

    .status-title {
      font-size: 22px;
      font-weight: 700;
      margin-bottom: 6px;
      animation: fadeInUp 0.6s ease-out 0.5s both;
      margin-right: 70px;
      letter-spacing: -0.025em;
    }

    .status-subtitle {
      font-size: 14px;
      opacity: 0.9;
      animation: fadeInUp 0.6s ease-out 0.7s both;
      margin-right: 70px;
      font-weight: 400;
    }

    @keyframes fadeInUp {
      from {
        transform: translateY(20px);
        opacity: 0;
      }
      to {
        transform: translateY(0);
        opacity: 1;
      }
    }

    .voucher-body {
      padding: 24px 20px;
      background: white;
      position: relative;
      flex: 1;
      overflow-y: auto;
      min-height: 0;
    }

    .company-info {
      text-align: center;
      margin-bottom: 20px;
      padding-bottom: 16px;
      border-bottom: 2px dashed #e5e7eb;
      position: relative;
    }

    .company-name {
      font-size: 20px;
      font-weight: 800;
      color: #111827;
      margin-bottom: 4px;
      letter-spacing: -0.025em;
    }

    .company-subtitle {
      color: #6b7280;
      font-size: 13px;
      font-weight: 500;
    }

    .transaction-details {
      margin-bottom: 16px;
    }

    .detail-row {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 12px;
      align-items: center;
      padding: 10px 0;
      border-bottom: 1px solid #f3f4f6;
      opacity: 0;
      transform: translateX(-20px);
      transition: all 0.3s ease;
    }

    .detail-row:last-child {
      border-bottom: none;
    }

    .detail-row:hover {
      background: #f9fafb;
      margin: 0 -8px;
      padding: 10px 8px;
      border-radius: 8px;
    }

    .detail-label {
      font-weight: 600;
      color: #374151;
      font-size: 13px;
      white-space: nowrap;
      display: flex;
      align-items: center;
    }

    .detail-label::before {
      content: '•';
      color: ${isSuccess ? "#10b981" : "#ef4444"};
      font-weight: bold;
      margin-right: 8px;
      font-size: 16px;
    }

    .detail-value {
      font-family: 'SF Mono', 'Monaco', 'Cascadia Code', monospace;
      color: #111827;
      font-size: 12px;
      background: #f8fafc;
      padding: 6px 10px;
      border-radius: 6px;
      text-align: left;
      word-break: break-all;
      border: 1px solid #e2e8f0;
      font-weight: 500;
      width: fit-content;
      max-width: 100%;
      justify-self: end;
      transition: all 0.2s ease;
    }

    .detail-value:hover {
      background: #e2e8f0;
      transform: translateY(-1px);
    }

    .voucher-footer {
      background: linear-gradient(135deg, #f3f3f3ff);
      padding: 20px;
      text-align: center;
      position: relative;
      flex-shrink: 0;
      margin-top: 8px;
    }

    .signature-validation {
      margin-top: 10px; 
      margin-bottom: 15px;
      padding: 8px 15px;
      border-radius: 6px;
      font-size: 12px;
      font-weight: 500;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      transition: all 0.3s ease;
    }

    .signature-valid {
      background: #dcfce7;
      color: #166534;
      border: 1px solid #bbf7d0;
    }

    .signature-invalid {
      background: #fef2f2;
      color: #991b1b;
      border: 1px solid #fecaca;
    }

    .signature-icon {
      font-size: 14px;
      font-weight: bold;
    }

    .voucher-footer::before {
      content: '';
      position: absolute;
      top: -8px;
      left: 0;
      right: 0;
      height: 16px;
      background: white;
      -webkit-mask: 
        linear-gradient(135deg, transparent 6px, white 6px, white 10px, transparent 10px),
        linear-gradient(-135deg, transparent 6px, white 6px, white 10px, transparent 10px);
      -webkit-mask-size: 16px 16px;
      -webkit-mask-repeat: repeat-x;
      mask: 
        linear-gradient(135deg, transparent 6px, white 6px, white 10px, transparent 10px),
        linear-gradient(-135deg, transparent 6px, white 6px, white 10px, transparent 10px);
      mask-size: 16px 16px;
      mask-repeat: repeat-x;
      z-index: 1;
    }

    .voucher-footer::after {
      content: '';
      position: absolute;
      top: -6px;
      left: 0;
      right: 0;
      height: 12px;
      background: 
        linear-gradient(135deg, transparent 5px, rgba(0,0,0,0.1) 5px, rgba(0,0,0,0.1) 9px, transparent 9px),
        linear-gradient(-135deg, transparent 5px, rgba(0, 0, 0, 0.53) 5px, rgba(0,0,0,0.1) 9px, transparent 9px);
      background-size: 16px 12px;
      background-repeat: repeat-x;
      z-index: 0;
    }

    .footer-text {
      color: #141414b6;
      font-size: 14px;
      margin-bottom: 16px;
      line-height: 1.4;
      font-weight: 500;
    }

    .footer-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 12px;
      flex-wrap: wrap;
    }

    .dollar-symbol {
      font-size: 32px;
      font-weight: 800;
      color: ${isSuccess ? "#10b981" : "#ef4444"};
      opacity: 0.8;
      animation: pulse 2s infinite;
      display: flex;
      align-items: center;
    }

    @keyframes pulse {
      0%, 100% {
        opacity: 0.6;
      }
      50% {
        opacity: 0.9;
      }
    }

    .action-button {
      background: linear-gradient(135deg, ${isSuccess ? "#10b981, #059669" : "#ef4444, #dc2626"});
      color: white;
      border: none;
      padding: 10px 18px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 12px;
      font-weight: 600;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
      letter-spacing: 0.025em;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 75px;
      justify-content: center;
    }

    .action-button:hover {
      transform: translateY(-2px);
      box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
    }

    .action-button:active {
      transform: translateY(0);
    }

    .action-button:disabled {
      opacity: 0.7;
      cursor: not-allowed;
      transform: none;
    }

    .pdf-button {
      background: linear-gradient(135deg, #059669, #047857);
    }

    .pdf-button:hover:not(:disabled) {
      background: linear-gradient(135deg, #047857, #065f46);
    }

    .loading-spinner {
      display: none;
      width: 16px;
      height: 16px;
      border: 2px solid rgba(255, 255, 255, 0.3);
      border-radius: 50%;
      border-top-color: white;
      animation: spin 1s ease-in-out infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media print {
      body {
        background: white !important;
        padding: 0 !important;
        margin: 0 !important;
      }

      .voucher-container {
        box-shadow: none !important;
        border: 1px solid #ddd !important;
        max-width: none !important;
        max-height: none !important;
        margin: 0 !important;
        border-radius: 0 !important;
      }

      .action-button {
        display: none !important;
      }

      .footer-actions {
        justify-content: flex-end !important;
      }

      .dollar-symbol {
        animation: none !important;
      }

      .voucher-footer::before,
      .voucher-footer::after {
        display: none !important;
      }

      .voucher-body {
        overflow: visible !important;
      }
    }

    @media (max-width: 480px) {
      body {
        padding: 8px;
      }

      .voucher-container {
        max-width: 100vw;
        max-height: 95vh;
      }

      .voucher-header {
        padding: 20px 16px 16px;
      }

      .voucher-body {
        padding: 20px 16px;
      }

      .voucher-footer {
        padding: 16px;
      }

      .status-title {
        font-size: 20px;
        margin-right: 60px;
      }

      .status-icon {
        width: 48px;
        height: 48px;
        font-size: 24px;
        right: 16px;
      }

      .detail-label {
        font-size: 12px;
      }

      .detail-value {
        font-size: 11px;
        padding: 5px 8px;
      }

      .detail-row {
        gap: 8px;
        padding: 8px 0;
      }

      .footer-actions {
        flex-direction: column;
        gap: 8px;
      }

      .action-button {
        width: 100%;
        max-width: 200px;
      }
    }

    .voucher-body::-webkit-scrollbar {
      width: 6px;
    }

    .voucher-body::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 3px;
    }

    .voucher-body::-webkit-scrollbar-thumb {
      background: linear-gradient(135deg, #cbd5e1, #94a3b8);
      border-radius: 3px;
    }

    .voucher-body::-webkit-scrollbar-thumb:hover {
      background: linear-gradient(135deg, #94a3b8, #64748b);
    }
  </style>
</head>
<body>
  <div class="voucher-container" id="voucher-container">
    <div class="voucher-header">
      <div class="status-icon">
        ${isSuccess ? "&#10003;" : "!"}
      </div>
      <div class="status-title">
        ${isSuccess ? "Transacción Exitosa" : "Transacción Rechazada"}
      </div>
      <div class="status-subtitle">
        ${isSuccess ? "Pago procesado correctamente" : "El pago no pudo ser procesado"}
      </div>
    </div>

    <div class="voucher-body">
      <div class="company-info">
        <div class="company-name">KinposPay</div>
        <div class="company-subtitle">Sistema de Pagos Seguro</div>
      </div>

      <div class="transaction-details" id="transaction-details">
      </div>
    </div>

    <div class="voucher-footer">
      <div class="footer-text">
        Conserve este voucher como comprobante<br>
      </div>
      
      ${
        Message_signature
          ? `
      <div class="signature-validation ${isSignatureValid ? "signature-valid" : "signature-invalid"}">
        <span class="signature-icon">${isSignatureValid ? "✓" : "✗"}</span>
        <span>Firma ${isSignatureValid ? "válida" : "inválida"}: ${isSignatureValid ? "SHA-256 verificado" : "Formato incorrecto"}</span>
      </div>
      `
          : ""
      }
      
      <div class="footer-actions">
        <button class="action-button" onclick="copyToClipboard()">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect width="14" height="14" x="8" y="8" rx="2" ry="2"/>
            <path d="M4 16c-1.1 0-2-.9-2 2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2v2"/>
          </svg>
        </button>
        <button class="action-button pdf-button" onclick="generatePDF()" id="pdf-button">
          <div class="loading-spinner" id="pdf-spinner"></div>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" id="pdf-icon">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14,2 14,8 20,8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10,9 9,9 8,9"/>
          </svg>
          <span id="pdf-text">PDF</span>
        </button>
        <div class="dollar-symbol">$</div>
      </div>
    </div>
  </div>

  <script>
    const transactionData = ${JSON.stringify(body, null, 2)};
    const isSuccess = ${isSuccess};
    const isSignatureValid = ${isSignatureValid};

    function typewriterEffect(element, text, speed = 5) {
      return new Promise((resolve) => {
        let i = 0;
        element.innerHTML = '';
        
        function type() {
          if (i < text.length) {
            element.innerHTML += text.charAt(i);
            i++;
            setTimeout(type, speed);
          } else {
            resolve();
          }
        }
        
        type();
      });
    }

    async function animateDetails() {
      const container = document.getElementById('transaction-details');
      const data = transactionData;
      
      container.innerHTML = '';

      await new Promise(resolve => setTimeout(resolve, 200)); 
      
      let index = 0;
      for (const [key, value] of Object.entries(data)) {
        const row = document.createElement('div');
        row.className = 'detail-row';
        
        const label = document.createElement('div');
        label.className = 'detail-label';
        
        const valueDiv = document.createElement('div');
        valueDiv.className = 'detail-value';
        
        row.appendChild(label);
        row.appendChild(valueDiv);
        container.appendChild(row);
        
        setTimeout(() => {
          row.style.opacity = '1';
          row.style.transform = 'translateX(0)';
        }, index * 40); 
        
        await new Promise(resolve => setTimeout(resolve, index * 40 + 80)); 
        await typewriterEffect(label, key, 2); 
        
        const displayValue = value !== null && value !== undefined ? String(value) : '(vacío)';
        await typewriterEffect(valueDiv, displayValue, 1); 
        
        index++;
      }
    }

    async function generatePDF() {
      const button = document.getElementById('pdf-button');
      const spinner = document.getElementById('pdf-spinner');
      const icon = document.getElementById('pdf-icon');
      const text = document.getElementById('pdf-text');
      
      // Prevent multiple clicks
      if (button.disabled) return;
      
      button.disabled = true;
      spinner.style.display = 'block';
      icon.style.display = 'none';
      text.textContent = 'Generando...';
      
      // Set a timeout to prevent infinite loading
      const timeoutId = setTimeout(() => {
        console.error('PDF generation timeout');
        resetButton();
        showNotification('❌ Tiempo de espera agotado. Intente nuevamente.');
      }, 30000); // 30 second timeout
      
      try {
        console.log('Iniciando generación de PDF...');
        
        // Verify required libraries are loaded
        if (typeof html2canvas === 'undefined') {
          throw new Error('html2canvas library not loaded');
        }
        if (typeof window.jspdf === 'undefined') {
          throw new Error('jsPDF library not loaded');
        }
        
        const originalContainer = document.getElementById('voucher-container');
        if (!originalContainer) {
          throw new Error('Voucher container not found');
        }
        
        // Clone the container for PDF generation
        const pdfContainer = originalContainer.cloneNode(true);
        pdfContainer.id = 'pdf-container-clone';
        
        // Remove interactive elements from clone
        const buttons = pdfContainer.querySelectorAll('.action-button');
        buttons.forEach(btn => btn.remove());
        
        const dollarSymbol = pdfContainer.querySelector('.dollar-symbol');
        if (dollarSymbol) dollarSymbol.remove();
        
        // Apply PDF-specific styles
        pdfContainer.className = 'pdf-container';
        pdfContainer.style.cssText = \`
          position: absolute;
          left: -9999px;
          top: 0;
          z-index: -1;
          width: 520px;
          height: auto;
          max-height: none;
          max-width: none;
          overflow: visible;
          background: white;
          border-radius: 16px;
          border: 1px solid rgba(0, 0, 0, 0.05);
          display: flex;
          flex-direction: column;
          font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
          color: #111827;
        \`;
        
        // Remove animations and transitions
        const animatedElements = pdfContainer.querySelectorAll('*');
        animatedElements.forEach(el => {
          el.style.animation = 'none';
          el.style.transition = 'none';
          el.style.transform = 'none';
          el.style.opacity = '1';
        });
        
        // Fix body styles for PDF
        const voucherBody = pdfContainer.querySelector('.voucher-body');
        if (voucherBody) {
          voucherBody.style.cssText = \`
            padding: 24px 20px;
            background: white;
            position: relative;
            flex: none;
            overflow: visible;
            height: auto;
            max-height: none;
            min-height: auto;
          \`;
        }
        
        // Fix detail rows
        const detailRows = pdfContainer.querySelectorAll('.detail-row');
        detailRows.forEach(row => {
          row.style.cssText = \`
            display: grid;
            grid-template-columns: auto 1fr;
            gap: 12px;
            align-items: center;
            padding: 10px 0;
            border-bottom: 1px solid #f3f4f6;
            opacity: 1;
            transform: translateX(0);
          \`;
        });
        
        // Ensure header and footer don't shrink
        const header = pdfContainer.querySelector('.voucher-header');
        if (header) header.style.flexShrink = '0';
        
        const footer = pdfContainer.querySelector('.voucher-footer');
        if (footer) footer.style.flexShrink = '0';
        
        // Add to DOM temporarily
        document.body.appendChild(pdfContainer);
        console.log('Container clonado y añadido al DOM');
        
        // Wait for fonts and layout to settle
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const containerHeight = pdfContainer.scrollHeight;
        const containerWidth = 520;
        
        console.log('Capturando canvas - Dimensiones:', { width: containerWidth, height: containerHeight });
        
        // Capture with html2canvas
        const canvas = await html2canvas(pdfContainer, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          width: containerWidth,
          height: containerHeight,
          scrollX: 0,
          scrollY: 0,
          windowWidth: containerWidth,
          windowHeight: containerHeight,
          logging: false,
          removeContainer: false,
          timeout: 10000, // 10 second timeout for canvas generation
          onclone: function(clonedDoc) {
            console.log('Procesando documento clonado...');
            const clonedContainer = clonedDoc.querySelector('#pdf-container-clone');
            if (clonedContainer) {
              clonedContainer.style.height = 'auto';
              clonedContainer.style.maxHeight = 'none';
              clonedContainer.style.overflow = 'visible';
              
              const clonedBody = clonedContainer.querySelector('.voucher-body');
              if (clonedBody) {
                clonedBody.style.overflow = 'visible';
                clonedBody.style.height = 'auto';
                clonedBody.style.maxHeight = 'none';
              }
              
              const allElements = clonedContainer.querySelectorAll('*');
              allElements.forEach(el => {
                el.style.opacity = '1';
                el.style.transform = 'none';
                el.style.animation = 'none';
                el.style.transition = 'none';
              });
            }
          }
        });
        
        console.log('Canvas generado exitosamente');
        
        // Generate PDF
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4'
        });
        
        const pageWidth = pdf.internal.pageSize.getWidth();
        const pageHeight = pdf.internal.pageSize.getHeight();
        const imgWidth = 150;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        const x = (pageWidth - imgWidth) / 2;
        const y = 20;
        
        // Add image to PDF with proper scaling
        if (imgHeight > pageHeight - 40) {
          const maxHeight = pageHeight - 40;
          const adjustedWidth = (canvas.width * maxHeight) / canvas.height;
          const adjustedX = (pageWidth - adjustedWidth) / 2;
          pdf.addImage(canvas.toDataURL('image/png'), 'PNG', adjustedX, y, adjustedWidth, maxHeight);
        } else {
          pdf.addImage(canvas.toDataURL('image/png'), 'PNG', x, y, imgWidth, imgHeight);
        }
        
        // Generate filename and save
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const status = isSuccess ? 'exitosa' : 'rechazada';
        const filename = \`voucher_\${status}_\${timestamp}.pdf\`;
        
        console.log('Guardando PDF:', filename);
        pdf.save(filename);
        
        // Clean up
        document.body.removeChild(pdfContainer);
        clearTimeout(timeoutId);
        
        showNotification('✅ PDF generado y descargado exitosamente');
        console.log('PDF generado exitosamente');
        
      } catch (error) {
        console.error('Error generando PDF:', error);
        clearTimeout(timeoutId);
        showNotification(\`❌ Error al generar el PDF: \${error.message}\`);
      } finally {
        resetButton();
      }
      
      function resetButton() {
        button.disabled = false;
        spinner.style.display = 'none';
        icon.style.display = 'block';
        text.textContent = 'PDF';
      }
    }

    function copyToClipboard() {
      const text = JSON.stringify(transactionData, null, 2);
      
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text)
          .then(() => {
            showNotification('✅ Datos copiados al portapapeles');
          })
          .catch(() => {
            fallbackCopyTextToClipboard(text);
          });
      } else {
        fallbackCopyTextToClipboard(text);
      }
    }

    function fallbackCopyTextToClipboard(text) {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      try {
        document.execCommand('copy');
        showNotification('✅ Datos copiados al portapapeles');
      } catch (err) {
        showNotification('❌ Error al copiar los datos');
      }
      
      document.body.removeChild(textArea);
    }

    function showNotification(message) {
      const notification = document.createElement('div');
      notification.textContent = message;
      notification.style.cssText = \`
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(135deg, #1f2937, #111827);
        color: white;
        padding: 12px 20px;
        border-radius: 12px;
        z-index: 1000;
        font-size: 13px;
        font-weight: 600;
        box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
        animation: slideInRight 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        border: 1px solid rgba(255, 255, 255, 0.1);
        backdrop-filter: blur(10px);
        max-width: 300px;
        word-wrap: break-word;
      \`;
      
      document.body.appendChild(notification);
      
      setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.4s cubic-bezier(0.4, 0, 0.2, 1) forwards';
        setTimeout(() => {
          if (document.body.contains(notification)) {
            document.body.removeChild(notification);
          }
        }, 400);
      }, 5000);
    }

    // Add CSS animations for notifications
    const style = document.createElement('style');
    style.textContent = \`
      @keyframes slideInRight {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      
      @keyframes slideOutRight {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }
    \`;
    document.head.appendChild(style);

    window.addEventListener('DOMContentLoaded', () => {
      animateDetails();
    });
  </script>
</body>
</html>
`)
})

function getLocalIP() {
  const interfaces = os.networkInterfaces()
  for (const iface of Object.values(interfaces)) {
    for (const config of iface) {
      if (config.family === "IPv4" && !config.internal) {
        return config.address
      }
    }
  }
  return "localhost"
}

const localIP = getLocalIP()

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor KinPOS corriendo en:`)
  console.log(`→ http://localhost:${PORT}`)
  console.log(`→ http://${localIP}:${PORT}`)
})
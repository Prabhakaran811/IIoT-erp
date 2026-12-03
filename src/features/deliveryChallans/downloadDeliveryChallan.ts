import html2pdf from "html2pdf.js";

export async function downloadDeliveryChallan(sheet: HTMLDivElement, challanNumber: string) {
  const safeNumber = challanNumber.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "-").trim();
  const noPageBreaks = { pagebreak: { mode: [] } };
  const worker = html2pdf().set({
    margin: 8,
    filename: `Delivery-Challan-${safeNumber || "document"}.pdf`,
    image: { type: "jpeg", quality: 0.98 },
    enableLinks: false,
    html2canvas: { scale: 2, windowWidth: 1024 },
    jsPDF: { unit: "mm", format: "a4", orientation: "portrait" },
    ...noPageBreaks,
  }).from(sheet).toCanvas();

  const canvas: HTMLCanvasElement = await worker.get("canvas");
  const pageSize: { inner: { ratio: number } } = await worker.get("pageSize");
  // Match html2pdf's pixel rounding so the fitted image cannot spill onto a second page.
  const pageHeight = Math.floor(canvas.width * pageSize.inner.ratio);
  if (canvas.height > pageHeight) {
    const fitted = document.createElement("canvas");
    fitted.width = canvas.width;
    fitted.height = pageHeight;
    const context = fitted.getContext("2d");
    if (!context) throw new Error("Could not resize the delivery challan.");
    const width = canvas.width * (pageHeight / canvas.height);
    context.fillStyle = "#fff";
    context.fillRect(0, 0, fitted.width, fitted.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(canvas, (fitted.width - width) / 2, 0, width, pageHeight);
    await worker.from(fitted).save();
    return;
  }
  await worker.save();
}

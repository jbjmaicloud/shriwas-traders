import jsPDF from "jspdf";

export const generatePaymentPDF = (payment) => {

const pdf = new jsPDF();

let y = 15;

const pageWidth = pdf.internal.pageSize.getWidth();
const right = pageWidth - 14;
const amountRight = pageWidth - 25;

/* ================= DATE FORMAT ================= */

const formatDate = (date) => {

const d = new Date(date);

const day = String(d.getDate()).padStart(2,"0");
const month = String(d.getMonth()+1).padStart(2,"0");
const year = d.getFullYear();

return `${day}/${month}/${year}`;

};

/* ================= COMPANY HEADER ================= */

pdf.setFont("helvetica","bold");
pdf.setFontSize(18);
pdf.text("Shriwas Traders",14,y);

pdf.setFont("helvetica","normal");
pdf.setFontSize(11);

/* LEFT SIDE ADDRESS */

pdf.text(
"GRXW+RG9, Bidkar Ward, Sindhi Colony,",
14,
y+6
);

pdf.text(
"Hinganghat, Maharashtra – 442301",
14,
y+11
);

pdf.text(
"Mobile No: +91 9881737001, +91 9881737003",
14,
y+16
);

/* RIGHT SIDE PAYMENT INFO */

pdf.text(
`Payment No : ${payment.payment_no}`,
right,
y+6,
{align:"right"}
);

pdf.text(
`Date : ${formatDate(payment.payment_date)}`,
right,
y+11,
{align:"right"}
);

/* ================= LINE ================= */

y += 19;

pdf.line(14,y,pageWidth-14,y);

/* ================= TITLE ================= */

y += 5;

pdf.setFont("helvetica","bold");
pdf.setFontSize(14);

pdf.text(
"Payment Entry",
pageWidth/2,
y,
{align:"center"}
);

y += 6;

/* ================= ACCOUNT ================= */

pdf.setFont("helvetica","normal");
pdf.setFontSize(11);

pdf.text(`Mode of Payment : ${payment.account_type}`,14,y);

y += 6;

/* ================= REFERENCE ================= */

pdf.text(
`Reference : ${payment.reference_name?.trim() ? payment.reference_name : "-"}`,
14,
y
);

y += 6;

/* ================= TABLE HEADER ================= */

pdf.setFont("helvetica","bold");

pdf.text("Name of Party",14,y);
pdf.text("Amount",amountRight,y,{align:"right"});

y += 6;

pdf.setFont("helvetica","normal");

/* ================= DATA ================= */

pdf.text(payment.party_name || "-",14,y);

pdf.text(
Number(payment.amount).toLocaleString("en-IN"),
amountRight,
y,
{align:"right"}
);

y += 5;

/* ✅ MOBILE NO (NEW LINE) */

pdf.setFont("helvetica","normal");
pdf.setFontSize(10);

pdf.text(
`Mobile : ${payment.mobile_no || "-"}`,
14,
y
);

y += 6;

/* ================= LINE ================= */

pdf.line(14,y,pageWidth-14,y);

y += 5;

/* ================= TOTAL ================= */

pdf.setFont("helvetica","bold");

pdf.text(
`Total : ${Number(payment.amount).toLocaleString("en-IN")}`,
amountRight,
y,
{align:"right"}
);

y += 5;

/* ================= FOOTER ================= */

pdf.setFont("helvetica","italic");
pdf.setFontSize(10);

pdf.text("Thank you",14,y);

return pdf;

};
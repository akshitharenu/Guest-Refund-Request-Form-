"use client";

import { useState, useRef } from "react";

interface FormData {
  fullName: string;
  email: string;
  bookingReference: string;
  bookingDate: string;
  refundReason: string;
  additionalDetails: string;
}

interface SubmissionResult {
  id: string;
  fullName: string;
  email: string;
  bookingReference: string;
  bookingDate: string;
  refundReason: string;
  additionalDetails: string;
  fileUrl: string | null;
  fileName: string | null;
  submittedAt: string;
}

const REFUND_REASONS = [
  "Property Issue",
  "Booking Error",
  "Personal Reasons",
  "Other",
];

export default function Home() {
  const [formData, setFormData] = useState<FormData>({
    fullName: "",
    email: "",
    bookingReference: "",
    bookingDate: "",
    refundReason: "",
    additionalDetails: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submission, setSubmission] = useState<SubmissionResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isOlderThan90Days = (): boolean => {
    if (!formData.bookingDate) return false;
    const bookingDate = new Date(formData.bookingDate);
    const today = new Date();
    const diffTime = today.getTime() - bookingDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 90;
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required";
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }
    if (!formData.bookingReference.trim())
      newErrors.bookingReference = "Booking reference is required";
    if (!formData.bookingDate)
      newErrors.bookingDate = "Booking date is required";
    if (!formData.refundReason)
      newErrors.refundReason = "Please select a refund reason";
    if (!formData.additionalDetails.trim())
      newErrors.additionalDetails = "Please provide additional details";

    if (file) {
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        newErrors.file = "File must be under 10MB";
      }
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
      ];
      if (!allowedTypes.includes(file.type)) {
        newErrors.file = "Only JPG, PNG, WebP, and PDF files are allowed";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const body = new FormData();
      body.append("fullName", formData.fullName);
      body.append("email", formData.email);
      body.append("bookingReference", formData.bookingReference);
      body.append("bookingDate", formData.bookingDate);
      body.append("refundReason", formData.refundReason);
      body.append("additionalDetails", formData.additionalDetails);
      if (file) body.append("file", file);

      const res = await fetch("/api/refund", {
        method: "POST",
        body,
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Submission failed");
      }

      const data = await res.json();

      setSubmission({
        id: data.id,
        fullName: formData.fullName,
        email: formData.email,
        bookingReference: formData.bookingReference,
        bookingDate: formData.bookingDate,
        refundReason: formData.refundReason,
        additionalDetails: formData.additionalDetails,
        fileUrl: data.file_url,
        fileName: data.file_name,
        submittedAt: new Date(data.created_at).toLocaleString(),
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong";
      alert(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    if (errors.file) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.file;
        return next;
      });
    }
  };

  const handleNewRequest = () => {
    setFormData({
      fullName: "",
      email: "",
      bookingReference: "",
      bookingDate: "",
      refundReason: "",
      additionalDetails: "",
    });
    setFile(null);
    setSubmission(null);
    setErrors({});
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Success summary view
  if (submission) {
    return (
      <main className="min-h-screen bg-gray-50 py-8 px-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-green-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">
                Refund Request Submitted
              </h1>
              <p className="text-gray-500 mt-1">
                Reference ID:{" "}
                <span className="font-mono font-semibold">
                  {submission.id.slice(0, 8).toUpperCase()}
                </span>
              </p>
            </div>

            <div className="border rounded-xl divide-y">
              <SummaryRow label="Full Name" value={submission.fullName} />
              <SummaryRow label="Email" value={submission.email} />
              <SummaryRow
                label="Booking Reference"
                value={submission.bookingReference}
              />
              <SummaryRow
                label="Booking Date"
                value={new Date(submission.bookingDate).toLocaleDateString(
                  "en-US",
                  { year: "numeric", month: "long", day: "numeric" }
                )}
              />
              <SummaryRow
                label="Refund Reason"
                value={submission.refundReason}
              />
              <SummaryRow
                label="Additional Details"
                value={submission.additionalDetails}
              />
              {submission.fileName && (
                <SummaryRow
                  label="Attached File"
                  value={submission.fileName}
                  isLink={submission.fileUrl || undefined}
                />
              )}
              <SummaryRow label="Submitted At" value={submission.submittedAt} />
            </div>

            {isOlderThan90Days() && (
              <div className="mt-4 bg-yellow-50 border border-yellow-300 rounded-lg p-4 text-yellow-800 text-sm">
                Note: Your booking is outside the standard 90-day refund window.
                Your request will be reviewed on a case-by-case basis.
              </div>
            )}

            <button
              onClick={handleNewRequest}
              className="mt-6 w-full bg-gray-900 text-white py-3 rounded-xl font-medium hover:bg-gray-800 transition-colors"
            >
              Submit Another Request
            </button>
          </div>
        </div>
      </main>
    );
  }

  // Form view
  return (
    <main className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900">
              Guest Refund Request
            </h1>
            <p className="text-gray-500 mt-1">
              Please fill out the form below to submit your refund request.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <Field label="Full Name" error={errors.fullName} required>
              <input
                type="text"
                name="fullName"
                value={formData.fullName}
                onChange={handleChange}
                placeholder="John Doe"
                className={inputClass(errors.fullName)}
              />
            </Field>

            <Field label="Email Address" error={errors.email} required>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="john@example.com"
                className={inputClass(errors.email)}
              />
            </Field>

            <Field
              label="Booking Reference"
              error={errors.bookingReference}
              required
            >
              <input
                type="text"
                name="bookingReference"
                value={formData.bookingReference}
                onChange={handleChange}
                placeholder="e.g. BK-20240101-001"
                className={inputClass(errors.bookingReference)}
              />
            </Field>

            <Field label="Booking Date" error={errors.bookingDate} required>
              <input
                type="date"
                name="bookingDate"
                value={formData.bookingDate}
                onChange={handleChange}
                className={inputClass(errors.bookingDate)}
              />
            </Field>

            {isOlderThan90Days() && (
              <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 text-yellow-800 text-sm flex gap-3 items-start">
                <svg
                  className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>
                  Your booking is outside the standard refund window. Your
                  request will be reviewed on a case-by-case basis.
                </span>
              </div>
            )}

            <Field label="Refund Reason" error={errors.refundReason} required>
              <select
                name="refundReason"
                value={formData.refundReason}
                onChange={handleChange}
                className={inputClass(errors.refundReason)}
              >
                <option value="">Select a reason...</option>
                {REFUND_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label="Additional Details"
              error={errors.additionalDetails}
              required
            >
              <textarea
                name="additionalDetails"
                value={formData.additionalDetails}
                onChange={handleChange}
                rows={4}
                placeholder="Please describe your reason for requesting a refund..."
                className={
                  inputClass(errors.additionalDetails) + " resize-none"
                }
              />
            </Field>

            <Field label="Supporting Document" error={errors.file}>
              <div className="relative">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 file:cursor-pointer cursor-pointer border border-gray-300 rounded-xl"
                />
                <p className="text-xs text-gray-400 mt-1">
                  Optional. JPG, PNG, WebP, or PDF (max 10MB)
                </p>
              </div>
            </Field>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-blue-600 text-white py-3 rounded-xl font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg
                    className="animate-spin h-5 w-5"
                    viewBox="0 0 24 24"
                    fill="none"
                  >
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  Submitting...
                </span>
              ) : (
                "Submit Refund Request"
              )}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}

function Field({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1.5">
        {label}
        {required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
    </div>
  );
}

function SummaryRow({
  label,
  value,
  isLink,
}: {
  label: string;
  value: string;
  isLink?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:justify-between px-4 py-3 gap-1">
      <span className="text-sm text-gray-500">{label}</span>
      {isLink ? (
        <a
          href={isLink}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-medium text-blue-600 hover:underline sm:text-right"
        >
          {value}
        </a>
      ) : (
        <span className="text-sm font-medium text-gray-900 sm:text-right max-w-[60%] break-words">
          {value}
        </span>
      )}
    </div>
  );
}

function inputClass(error?: string) {
  return `w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 transition-colors ${
    error
      ? "border-red-400 focus:ring-red-200"
      : "border-gray-300 focus:ring-blue-200 focus:border-blue-400"
  }`;
}

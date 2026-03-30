import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const isVercel = process.env.VERCEL === "1";
const DATA_FILE = isVercel
  ? "/tmp/submissions.json"
  : path.join(process.cwd(), "data", "submissions.json");
const UPLOAD_DIR = isVercel
  ? "/tmp/uploads"
  : path.join(process.cwd(), "public", "uploads");

function ensureDirectories() {
  if (!isVercel) {
    const dataDir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

function readSubmissions(): Record<string, unknown>[] {
  try {
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeSubmissions(data: Record<string, unknown>[]) {
  ensureDirectories();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const fullName = formData.get("fullName") as string;
    const email = formData.get("email") as string;
    const bookingReference = formData.get("bookingReference") as string;
    const bookingDate = formData.get("bookingDate") as string;
    const refundReason = formData.get("refundReason") as string;
    const additionalDetails = formData.get("additionalDetails") as string;
    const file = formData.get("file") as File | null;

    if (
      !fullName ||
      !email ||
      !bookingReference ||
      !bookingDate ||
      !refundReason ||
      !additionalDetails
    ) {
      return NextResponse.json(
        { error: "All required fields must be filled" },
        { status: 400 }
      );
    }

    let fileUrl: string | null = null;
    let fileName: string | null = null;

    if (file && file.size > 0) {
      const maxSize = 10 * 1024 * 1024;
      if (file.size > maxSize) {
        return NextResponse.json(
          { error: "File must be under 10MB" },
          { status: 400 }
        );
      }

      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "application/pdf",
      ];
      if (!allowedTypes.includes(file.type)) {
        return NextResponse.json(
          { error: "Only JPG, PNG, WebP, and PDF files are allowed" },
          { status: 400 }
        );
      }

      const fileExt = file.name.split(".").pop();
      const uniqueName = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${fileExt}`;

      ensureDirectories();
      const buffer = Buffer.from(await file.arrayBuffer());
      const filePath = path.join(UPLOAD_DIR, uniqueName);
      fs.writeFileSync(filePath, buffer);

      fileUrl = isVercel ? null : `/uploads/${uniqueName}`;
      fileName = file.name;
    }

    const id = crypto.randomUUID();
    const submission = {
      id,
      full_name: fullName,
      email,
      booking_reference: bookingReference,
      booking_date: bookingDate,
      refund_reason: refundReason,
      additional_details: additionalDetails,
      file_url: fileUrl,
      file_name: fileName,
      created_at: new Date().toISOString(),
    };

    const submissions = readSubmissions();
    submissions.push(submission);
    writeSubmissions(submissions);

    return NextResponse.json(submission, { status: 201 });
  } catch (err) {
    console.error("Submission error:", err);
    const message = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

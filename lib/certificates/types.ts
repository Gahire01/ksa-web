export type CertificateStatus = "VALID" | "REVOKED";

export interface PublicCertificate {
  trainingCompletion?: "UNCONFIRMED";
  status: CertificateStatus;
  studentNumber: number;
  contentHash: string;
  traineeName: string;
  courseName: string;
  courseCode: string;
  topics: string[];
  duration: string;
  issuedAt: string;
  trainerName: string;
  trainerTitle: string;
  signerName: string;
  signerTitle: string;
  revokedAt: string | null;
  revokedReason: string | null;
}

export interface PublicCertificateSearchHit {
  selectionToken: string;
  traineeName: string;
  courseName: string;
  certificateReference: string;
}

export type ScanReference = { type: "token" | "number"; value: string };

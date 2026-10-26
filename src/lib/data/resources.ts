export const RESOURCE_CATEGORIES = [
  "Documents",
  "Templates",
  "Software & Tools",
  "Guidelines & Standards",
  "Tutorial Videos",
  "Case Study",
  "Training Data",
  "References",
] as const;

export const FILE_TYPE_STYLE: Record<string, string> = {
  PDF: "bg-danger-light text-danger",
  DOCX: "bg-primary-light text-primary",
  DOC: "bg-primary-light text-primary",
  XLSX: "bg-success-light text-success",
  DWG: "bg-primary-light text-navy",
  MP4: "bg-purple-light text-purple",
  ZIP: "bg-accent-light text-accent",
  PPTX: "bg-accent-light text-accent",
};

export function fileTypeOf(name: string) {
  return (name.split(".").pop() ?? "FILE").toUpperCase().slice(0, 5);
}

export interface ResourceRow {
  id: string;
  title: string;
  description: string | null;
  category: string;
  file_type: string | null;
  file_url: string;
  size_bytes: number | null;
  tags: string[];
  download_count: number;
  created_at: string;
  uploader: { id: string; full_name: string } | null;
  course: { id: string; title: string } | null;
}

export const RESOURCE_SELECT =
  "id, title, description, category, file_type, file_url, size_bytes, tags, download_count, created_at, uploader:profiles!resources_uploaded_by_fkey(id, full_name), course:courses(id, title)";

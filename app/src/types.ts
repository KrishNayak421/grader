export type ItemType = "quiz" | "assignment" | "midterm";
export type Status = "graded" | "missing" | "pending";

export interface Item {
  id: string;
  type: ItemType;
  title: string;
  possible: number;
  status: Status;
  earned?: number;
  daysLate?: number;
  adjusted: number | null; // earned after late penalty, computed by the server
}

export interface StudentRow {
  id: number;
  name: string;
  grade: number | null;
  missingCount: number;
  pendingCount: number;
  items: Item[];
}

export interface StudentsPage {
  students: StudentRow[];
  page: number;
  pageSize: number;
  total: number;
  nextPage: number | null;
}

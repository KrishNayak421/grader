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

/** Server-side gradebook filter (applied before pagination). */
export interface Filter {
  q?: string;
  below?: number;
  missing?: string;
  pending?: string;
}

export interface CategoryResult {
  type: ItemType;
  earned: number;
  possible: number;
  percent: number | null;
}

export interface StudentDetail extends StudentRow {
  categories: CategoryResult[];
  missingItems: Item[];
  pendingItems: Item[];
  lateItems: Item[];
}

export interface Overview {
  studentCount: number;
  gradedStudentCount: number;
  classAverage: number | null;
  belowSixtyCount: number;
  missingItemCount: number;
  missingStudentCount: number;
  pendingItemCount: number;
  pendingStudentCount: number;
}

export type AskAction =
  | { type: "showGradebook"; filter: Filter; label: string }
  | { type: "openStudent"; studentId: number; name: string; label: string };

export interface AskResponse {
  reply: string;
  action?: AskAction;
  clarification?: { candidates: { id: number; name: string }[] };
  refused?: boolean;
}

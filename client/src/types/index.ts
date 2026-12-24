export type Role = "admin" | "operator" | "customer";

export interface Category {
  _id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  pricePerKg: number;
  acceptedExamples: string[];
  isActive?: boolean;
}

export interface Area {
  _id: string;
  name: string;
  city: string;
  description?: string;
  isActive?: boolean;
}

export interface PublicOverview {
  totalCollectedKg: number;
  totalRecycledKg: number;
  completedRequests: number;
  customersServed: number;
  activeAreas: number;
  activeCategories: number;
  recyclingCenters: number;
}

export interface AppNotification {
  _id: string;
  type: "REQUEST" | "PAYMENT" | "RECYCLING" | "ACCOUNT" | "SYSTEM";
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

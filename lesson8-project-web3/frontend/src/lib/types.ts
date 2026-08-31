export type CompanySummary = {
  id: number;
  name: string;
  slug: string;
  logoUrl: string | null;
};

export type CompanyFull = CompanySummary & {
  userId: number | null;
  description: string | null;
  website: string | null;
  industry: string | null;
  size: string | null;
  location: string | null;
  techStack: string[];
};

export type JobListItem = {
  id: number;
  title: string;
  slug: string;
  salaryMin: number | null;
  salaryMax: number | null;
  location: string;
  isRemote: boolean;
  category: "tech" | "nontech";
  jobType: string;
  tags: string[];
  postedAt: string;
  company: CompanySummary;
};

export type JobDetail = JobListItem & {
  description: string;
  benefits: string[];
  applyMethod: "internal" | "external";
  applyUrl: string | null;
  company: CompanyFull;
  similar: JobListItem[];
};

export type JobListResponse = {
  data: JobListItem[];
  total: number;
  page: number;
  pageSize: number;
};

export type JobDetailResponse = { data: JobDetail };

export type MetaResponse = {
  tags: string[];
  locations: string[];
  industries: string[];
  benefits: string[];
  totalJobs: number;
  totalCompanies: number;
};

export interface User {
  id: number;
  user_id: string;
  student_id: string;

  // Basic Info
  student_metadata: {
    academic_gap: string;
    country_name: string | null;
    father_title: string;
    rejected_visa: boolean;
    student_title: string;
    visa_rejection_reason: string | null;
    interested_countries: string[];
  };
  redeemed_coupons: {
    isActive: boolean;
    prefix: string;
    code: string;
    couponId: string;
  }[];
  phoneNumberVerified?: boolean | null;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  father_name?: string;
  gender?: string | null;
  dob?: string | null; // ISO string
  marital_status?: string | null;
  email: string;
  email_verified?: boolean;
  primary_phone_number?: string | null;
  secondary_phone_number?: string | null;
  primary_phone_country_code?: string | null;
  secondary_phone_country_code?: string | null;
  primary_verified: boolean;
  secondary_verified: boolean;
  country_name: string;
  state_name: string;
  city_name: string;
  // Address Info
  country_id?: number | null;
  state_id?: number | null;
  city_id?: number | null;
  address_line1?: string | null;
  address_line2?: string | null;
  pin_code?: string | null;

  // Passport Info
  passport_details: {
    passport_number: string;
    country_Of_issue: string;
    expiry_date: string;
  };

  // Qualification Info
  education_details: {
    edu_id: string;
    qualification_level: string;
    institution_name: string;
    qualification_name: string;
    field_of_study: string;
    completion_year: string;
    cgpa_or_percentage_value: string;
    out_of: string;
    grade_type: string;
    board_name: string;
    subject_specific_marks: SubjectSpecificMarks;
    backlogs: number;
    grades: number;
  }[];

  // Language Tests
  english_proficiency_test: {
    testName: string;
    overall: number;
    reading: number;
    writing: number;
    speaking: number;
    listening: number;
    validTillDate?: string;
    boardName?: string;
    englishMarks?: number;
  }[];

  // Academic Tests
  academic_proficiency_test: {
    testName: string;
    overallScore: number;
    quantScore: number;
    analyticalScore: number;
    verbalScore: number;
    testIdentificationNumber: number;
    testDate?: string;
    validTillDate?: string;
  }[];

  // Other Info
  account_status: "Active" | "Inactive" | string;
  account_type?: string | null;
  source?: string | null;
  date_created: string; // ISO date string
  success?: boolean;
}

export interface RegisterPayload {
  firstName?: string;
  lastName?: string | null;
  middleName?: string | null;
  email: string;
  role?: string; // or a union type if other roles exist
  phoneNumberVerified?: boolean | null;
  phone?: string | null;
  isVerified: boolean;
  hasNoLastName?: boolean;
  userId?: string;
  createdAt?: Date;
  updatedAt?: Date;
  userPhoto?: string | null;
  source?: string | null;
  platform?: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
  utm_content?: string | null;
  campaign_id?: string | null;
  campaign_type?: string | null;
  ad_id?: string | null;
}

export interface TwelfthMarks {
  Physics: number;
  Chemistry: number;
  Mathematics: number;
}

interface additional_subject {
  [key: string]: number | string;
}

export interface SubjectSpecificMarks {
  [key: string]:
    | number
    | Record<string, string>
    | Record<string, number | string>;
  additional_subject: additional_subject;
}

export interface StudentQualificationInfo {
  edu_id: string;
  qualification_level: string;
  institution_name: string;
  qualification_name: string;
  field_of_study: string;
  completion_year: string;
  cgpa_or_percentage_value: string;
  out_of: string;
  grade_type: string;
  board_name: string;
  subject_specific_marks: SubjectSpecificMarks;
  backlogs: number;
  grades: number;
}
export interface StudentLanguageTestInfo {
  test_name: string;
  overall: number;
  reading: number;
  writing: number;
  speaking: number;
  listening: number;
  valid_till_date?: string;
  board_name?: string;
  english_marks?: number;
}

export interface StudentAcademicTestInfo {
  test_name: string;
  overall_score: number;
  quant_score: number;
  analytical_score: number;
  verbal_score: number;
  test_identification_number: number;
  test_date?: string;
  valid_till_date?: string;
}
export type DeleteLanguageTestInfo = {
  testName: string;
  validTillDate: string;
};
export interface StudentDetails {
  studentBasicInfo?: PersonalInfo;
  studentAddressInfo?: AddressInfo;
  studentPassportInfo?: PassportInfo;
  studentAdditionalInfo?: BackgroundInfo;
  studentQualificationInfo?: QualificationInfo[];
  studentLanguageTestInfo?: LanguageTestInfo[];
  studentAcademicTestInfo?: AcademicTestInfo[];
  deleteLanguageTest?: DeleteLanguageTestInfo;
  deleteAcademicTest?: DeleteLanguageTestInfo;
}

export interface UpdateUserPayload {
  id: string;
  payload: StudentDetails;
}

interface Remarks {
  remark: string;
  createdAt: string;
}

export type UserDocument = {
  doc_id: string;
  original_filename: string;
  doc_status: string;
  doc_type: string;
  doc_link: string;
  remarks: Remarks[];
  created_at: string;
  application_id: string;
  course_details: {
    course_id: string;
    course_name: string;
    college_name: string;
    course_level: string;
    course_stream: string[];
    course_specialisation: string;
  };
};

export interface UserDocumentRes {
  documents: UserDocument[];
}

export interface PersonalInfo {
  // studentTitle: string;
  // fatherTitle: string;
  firstName: string;
  middleName: string;
  lastName: string;
  gender: string;
  dob: string | null;
  maritalStatus: string;
  email: string;
  primaryPhoneNumber: string;
  secondaryPhoneNumber: string;
  fatherName: string;
}

export interface AddressInfo {
  countryName: string;
  pincode: string;
  stateName: string;
  cityName: string;
  addressLine1: string;
  addressLine2: string;
}

export interface PassportInfo {
  passportNumber: string;
  countryOfIssue: string;
  expiryDate: string;
}

export interface BackgroundInfo {
  rejectedVisa: boolean;
  reason: string;
  gap: string;
  countryName: string;
}

export interface AcademicTestInfo {
  testName: string;
  overallScore: number | string;
  quantScore: number | string;
  analyticalScore: number | string;
  verbalScore: number | string;
  testIdentificationNumber: number | string;
  testDate?: string;
  validTillDate?: string;
}

export interface QualificationInfo {
  eduId?: string;
  qualificationLevel: string;
  instituteName: string;
  qualificationName: string;
  fieldOfStudy: string;
  completionYear: string;
  cgpaOrPercentageValue: number;
  outOf: number;
  gradeType: string;
  title?: string;
  boardName: string;
  subjectSpecificMarks: SubjectSpecificMarks;
  backlogs: number;
  // grades: number;
}

export interface LanguageTestInfo {
  testName: string | null;
  overall: number | string | null;
  reading: number | string | null;
  writing: number | string | null;
  speaking: number | string | null;
  listening: number | string | null;
  validTillDate?: string;
  boardName?: string;
  testDate?: string;
  englishMarks?: number | string | null;
  testIdNumber?: string;
}

type CourseDetails = {
  course_id: string;
  course_name: string;
  college_name: string;
  course_level: string;
  course_stream: string[]; // parsed from JSON string
  course_specialisation: string;
};

interface RemarkItem {
  id: string;
  message: string;
  createdAt: {
    _seconds: number;
    _nanoseconds: number;
  };
  updatedAt: {
    _seconds: number;
    _nanoseconds: number;
  };
  documents: [];
}

export interface Documents {
  docId: string;
  userId: string;
  docType: string;
  originalFilename: string;
}

export interface RequestedDocument {
  documentName: string;
  requestedAt: FirestoreTimestamp;
  requestedBy: string;
  status: "requested" | "uploaded" | "rejected" | string; // extend if needed
  activeStepAtRequestTime: string;
}
export interface ApplicationStep {
  stepId: number;
  status: string;
  subStatus: string;
  progress: string;
  remarks: RemarkItem[];
  isPending?: boolean;
  fileLodgementStatus?: string;
  cbfStatus?: string;

  documents: Documents[];
  requestedDocuments: string[];
  pendingSubStatus?: {
    subStatus: string;
    createdAt: { _seconds: number; _nanoseconds: number };
    updatedAt: { _seconds: number; _nanoseconds: number };
    isActive: boolean;
    remarks: string;
  }[];
  // Add these missing properties
  rejectedSubStatus?: {
    subStatus: string;
    createdAt: { _seconds: number; _nanoseconds: number };
    updatedAt: { _seconds: number; _nanoseconds: number };
    isActive: boolean;
    remarks: string;
  }[];
  deferredSubStatus?: {
    subStatus: string;
    createdAt: { _seconds: number; _nanoseconds: number };
    updatedAt: { _seconds: number; _nanoseconds: number };
    isActive: boolean;
    remarks: string;
  }[];
  // Add computed properties
  isRejected?: boolean;
  isDeferred?: boolean;
  feePaymentDetails?: {
    feeType: string;
    feeAmount: string;
    deadlineDate: string;
    paymentLink: string;
    feeRemarks: string;
    createdAt?: { _seconds: number; _nanoseconds: number };
    createdBy?: string;
    paymentStatus?: string;
    currency?: string;
    refundType?: string;
  };
  feeDetails?: {
    feeType: string;
    feeAmount: string;
    currentFeeStatus: string;
    currency: string;
    deadlineDate: string;
    paymentLink: string;
  };

  interviewDetails?: {
    createdAt?: { _seconds: number; _nanoseconds: number };
    currentInterviewStatus: string;
    interviewDate: string;
    interviewId: string;
    interviewLink: string;
    interviewTime: string;
    topic: string;
  };

  gsInterviewDetails?: {
    createdAt?: { _seconds: number; _nanoseconds: number };
    currentInterviewStatus: string;
    interviewDate: string;
    interviewId: string;
    interviewLink: string;
    interviewTime: string;
    topic: string;
  };
}

export interface FirestoreTimestamp {
  _seconds: number;
  _nanoseconds: number;
}

export interface ApplicationData {
  country: string;
  createdAt: FirestoreTimestamp;
  createdBy: string;
  proofOfFund?: string | null;
  applicationOfficerId: string;
  requestedDocuments: RequestedDocument[];
  steps: ApplicationStep[];
}

export type Application = {
  applicationId: string;
  currentApplicationStatus: string;
  courseDetails: CourseDetails;
  studentId: string;
  addressInfo: {
    city: string;
    state: string;
    country: string;
  };
  countryName: string;
  appliedAt: string; // ISO date string
  steps: ApplicationData;

  intakeDetails: {
    month: string;
    year: string;
  };
};

export interface AppliedApplicationRes {
  data: Application[];
}

export interface RemarksMeeting {
  reason: string;
  changedTime: string;
  rescheduled: true;
  previousEndTime: {
    dateTime: string;
    timeZone: string;
  };
  previousStartTime: {
    dateTime: string;
    timeZone: string;
  };
}

export interface MeetingData {
  meetingId: string;
  studentId: string;
  admissionOfficerId: string | null;
  counsellorId: string;
  scheduledBy: string;
  meetingStatus: string;
  meetingMetadata: {
    id: string;
    end: {
      dateTime: string;
      timeZone: string;
    };
    start: {
      dateTime: string;
      timeZone: string;
    };
    remarks?: RemarksMeeting[];
    meetLink: string;
  };
  studentFirstName: string;
  studentMiddleName: string;
  studentLastName: string;
  userFirstName: string;
  userMiddleName: string;
  userLastName: string;
  userAboutInfo: string | null;
  userProfilePhoto: string | null;
  userRole: string;
}

export type Meeting = {
  data: MeetingData[];
  admissionOfficerInfo: admissionOfficer[];
  counsellorInfo: counselor[];
  count: number;
  status: boolean;
};

export interface admissionOfficer {
  admissionOfficerId: string;
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  phone: string | null;
  aboutInfo: string | null;
  profilePhotoLink: string | null;
  email: string;
  countryAssigned: string[];
  userRole: string;
}

export interface counselor {
  counsellorId: string;
  firstName: string | null;
  middleName: string | null;
  lastName: string | null;
  phone: string | null;
  aboutInfo: string | null;
  profilePhotoLink: string | null;
  email: string;
  countryAssigned: string[];
  userRole: string;
}

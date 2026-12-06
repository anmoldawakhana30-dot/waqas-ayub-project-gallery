export interface SocialLinks {
  github: string;
  linkedin: string;
  email: string;
}

export interface PortfolioProfile {
  name: string;
  roleSubtitle: string;
  aboutBio: string;
  photoUrl: string;
  photoPath: string;
  photoDisplayUrl?: string;
  resumeUrl: string;
  socialLinks: SocialLinks;
}

export interface PortfolioSkill {
  id: string;
  name: string;
  value: number;
  icon: string;
}

export interface PortfolioProject {
  id: string;
  name: string;
  stack: string;
  description: string;
  kind: string;
  icon: string;
  liveUrl: string;
  githubUrl: string;
  imageUrl: string;
  imagePath: string;
  displayImageUrl?: string;
}

export interface PortfolioContent {
  profile: PortfolioProfile;
  skills: PortfolioSkill[];
  projects: PortfolioProject[];
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  created_at: string;
}
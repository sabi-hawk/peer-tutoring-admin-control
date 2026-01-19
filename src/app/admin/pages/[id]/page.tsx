"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import SectionRenderer from "@/components/sections/SectionRenderer";
import { ISection } from "@/models/Section";
import FileUpload from "@/components/admin/FileUpload";
import IconUpload from "@/components/admin/IconUpload";
import Loader from "@/components/admin/Loader";
import { isContactPage } from "@/lib/about-page-templates";

interface Section {
  _id: string;
  pageId: string;
  type:
    | "hero"
    | "item-list"
    | "stats"
    | "category-list"
    | "about"
    | "highlights"
    | "cta"
    | "footer"
    | "features"
    | "cards"
    | "portfolio"
    | "tools"
    | "blog"
    | "process"
    | "faq"
    | "logos";
  content: {
    title?: string;
    subtitle?: string;
    description?: string;
    backgroundColor?: string;
    backgroundColorOpacity?: number;
    textColor?: string;
    buttonText?: string;
    buttonLink?: string;
    secondaryButtonText?: string;
    secondaryButtonLink?: string;
    image?: string;
    items?: Array<{
      icon?: string;
      title: string;
      description: string;
    }>;
    cardBackgroundColor?: string;
    cardTextColor?: string;
    cardBorderColor?: string;
    stats?: Array<{
      number: string;
      title: string;
      description: string;
    }>;
    leftContent?: string;
    rightContent?: string;
    categories?: Array<{
      icon?: string;
      name: string;
    }>;
    aboutImage?: string;
    aboutText?: string;
    aboutLink?: string;
    aboutLinkText?: string;
    highlights?: Array<{
      image?: string;
      title: string;
      description: string;
    }>;
    tools?: Array<{
      name?: string;
      icon?: string;
    }>;
    logos?: Array<{
      logo?: string;
      name?: string;
    }>;
    [key: string]: unknown;
  };
  order: number;
  isActive: boolean;
}

interface Page {
  _id: string;
  title: string;
  slug: string;
  content?: string;
}

export default function PageSectionsAdmin() {
  const params = useParams();
  const pageId = params.id as string;

  const [page, setPage] = useState<Page | null>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSectionForm, setShowSectionForm] = useState(false);
  const [showPagePreview, setShowPagePreview] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [sectionForm, setSectionForm] = useState({
    type: "hero" as Section["type"],
    content: {} as Section["content"],
    isActive: true,
  });

  const fetchData = useCallback(async () => {
    try {
      const pageRes = await fetch(`/api/pages/id/${pageId}`);
      const pageData = await pageRes.json();

      if (pageData.success) {
        setPage(pageData.data);

        // Fetch sections for all pages
        const sectionsRes = await fetch(`/api/sections?pageId=${pageId}`);
        const sectionsData = await sectionsRes.json();
        if (sectionsData.success) {
          setSections(sectionsData.data || []);
        }
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }, [pageId]);

  const handleApplyTemplate = async (templateName: string) => {
    if (
      !confirm(
        `This will replace all existing sections with the "${templateName}" template. Are you sure?`
      )
    )
      return;

    try {
      const res = await fetch("/api/pages/apply-template", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageId, templateName }),
      });

      const data = await res.json();
      if (data.success) {
        alert(data.message || "Template applied successfully!");
        await fetchData(); // Refresh sections
      } else {
        alert(data.error || "Error applying template");
      }
    } catch (error) {
      console.error("Error applying template:", error);
      alert("Error applying template");
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Auto-hide preview when section form is opened
  useEffect(() => {
    if (showSectionForm) {
      setShowPagePreview(false);
    }
  }, [showSectionForm]);

  const handleSectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingSection
        ? `/api/sections/${editingSection._id}`
        : "/api/sections";
      const method = editingSection ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...sectionForm,
          pageId,
          order: editingSection ? editingSection.order : sections.length,
        }),
      });

      const data = await res.json();
      if (data.success) {
        await fetchData();
        setShowSectionForm(false);
        setEditingSection(null);
        resetForm();
      } else {
        alert(data.error || "Error saving section");
      }
    } catch (error) {
      console.error("Error saving section:", error);
      alert("Error saving section");
    }
  };

  const handleDeleteSection = async (id: string) => {
    if (!confirm("Are you sure you want to delete this section?")) return;

    try {
      const res = await fetch(`/api/sections/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        await fetchData();
      } else {
        alert(data.error || "Error deleting section");
      }
    } catch (error) {
      console.error("Error deleting section:", error);
      alert("Error deleting section");
    }
  };

  const handleReorder = async (newSections: Section[]) => {
    try {
      const res = await fetch("/api/sections/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sections: newSections.map((section, index) => ({
            id: section._id,
            order: index,
          })),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSections(newSections);
      }
    } catch (error) {
      console.error("Error reordering:", error);
    }
  };

  const moveSection = (index: number, direction: "up" | "down") => {
    const newSections = [...sections];
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= newSections.length) return;

    [newSections[index], newSections[newIndex]] = [
      newSections[newIndex],
      newSections[index],
    ];
    setSections(newSections);
    handleReorder(newSections);
  };

  const editSection = (section: Section) => {
    setEditingSection(section);
    setSectionForm({
      type: section.type,
      content: section.content ? { ...section.content } : {},
      isActive: section.isActive,
    });
    setShowSectionForm(true);
  };

  // Get default content based on section type - aligned with homepage theme
  const getDefaultContent = (type: Section["type"]): Section["content"] => {
    const defaults: Record<Section["type"], any> = {
      hero: {
        title:
          "Empower Your Learning Journey\nWith Expert Tutoring & Courses",
        subtitle: "Quality Education for Every Student",
        description:
          "We offer comprehensive courses, personalized tutoring, quizzes, assessments, and FYP guidance. Join thousands of students who have achieved academic excellence through our proven teaching methods and expert instructors.",
        buttonText: "Explore Courses",
        buttonLink: "/items",
        secondaryButtonText: "Book a Session",
        secondaryButtonLink: "/contact",
        backgroundImage: "",
        backgroundVideo: "",
        backgroundOpacity: 0.3,
      },
      "item-list": {
        title: "Our Courses & Services",
        description:
          "Explore our comprehensive range of courses, tutoring services, and educational programs designed to help you succeed",
        backgroundColor: "theme-bg-white-green-gradient",
        items: [
          {
            icon: "📚",
            title: "Online Courses",
            description:
              "Interactive online courses covering various subjects with video lectures, assignments, and quizzes",
          },
          {
            icon: "✏️",
            title: "One-on-One Tutoring",
            description:
              "Personalized tutoring sessions tailored to your learning style and pace",
          },
          {
            icon: "📝",
            title: "Quizzes & Assessments",
            description:
              "Practice quizzes and comprehensive assessments to track your progress",
          },
          {
            icon: "🎓",
            title: "FYP Guidance",
            description:
              "Expert guidance for Final Year Projects with step-by-step support",
          },
        ],
      },
      stats: {
        title: "Our Impact",
        description:
          "Numbers that demonstrate our commitment to student success and educational excellence",
        backgroundColor: "white",
        stats: [
          {
            number: "5000+",
            title: "Students Enrolled",
            description:
              "Thousands of students have successfully completed our courses and achieved their academic goals.",
          },
          {
            number: "200+",
            title: "Expert Instructors",
            description:
              "A team of qualified teachers, tutors, and subject matter experts dedicated to student success.",
          },
          {
            number: "50+",
            title: "Courses Available",
            description:
              "Comprehensive course catalog covering various subjects, from fundamentals to advanced topics.",
          },
          {
            number: "4.9",
            title: "Student Satisfaction",
            description:
              "Consistently high ratings and positive feedback from students who trust us with their education.",
          },
        ],
      },
      cta: {
        title: "Ready to Start Your Learning Journey?",
        description:
          "Join thousands of successful students. Get started today and experience the difference that quality education and expert guidance can make in achieving your academic goals.",
        buttonText: "Enroll Now",
        buttonLink: "/items",
        backgroundColor: "theme-bg-white-green-gradient",
      },
      footer: {
        companyName: "Your Company",
        companyDescription:
          "Leading solutions provider delivering innovative services to businesses worldwide. We transform ideas into reality through cutting-edge development, cloud solutions, and digital transformation services.",
        email: "contact@example.com",
        phone: "+1 (555) 123-4567",
        address: "123 Business Street, City, State 12345",
        facebook: "",
        twitter: "",
        linkedin: "",
        github: "",
        quickLinks: [
          { title: "Home", href: "/" },
          { title: "About Us", href: "/about" },
          { title: "Items", href: "/items" },
          { title: "Categories", href: "/categories" },
          { title: "Portfolio", href: "/portfolio" },
          { title: "Blog", href: "/blog" },
          { title: "Contact", href: "/contact" },
        ],
        footerServices: [
          {
            title: "Custom Software Development",
            href: "/items/custom-software",
          },
          { title: "Web Development", href: "/items/web-development" },
          { title: "Mobile App Development", href: "/items/mobile-apps" },
          { title: "Backend Development", href: "/items/backend" },
          { title: "DevOps & Cloud Solutions", href: "/items/devops" },
          { title: "UI/UX Design", href: "/items/ui-ux" },
        ],
        newsletterText:
          "Subscribe to our newsletter for the latest technology insights, industry trends, and exclusive updates delivered straight to your inbox.",
        newsletterButtonText: "Subscribe Now",
        copyrightText: "© 2024 Your Company. All rights reserved.",
      },
      features: {
        title: "Why Choose Us",
        description:
          "Discover what makes us different and why thousands of students trust us with their education",
        backgroundColor: "theme-bg-white-green-gradient",
        image:
          "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/694e63f9000de0525ddc/view?project=694cc43b00225b94d30d",
        features: [
          {
            title: "Expert Instructors & Tutors",
            description:
              "Our team consists of qualified teachers, experienced tutors, and subject matter experts with years of teaching experience and proven track records in student success.",
          },
          {
            title: "Comprehensive Course Materials",
            description:
              "We provide well-structured course content, practice quizzes, assessments, and study materials designed to enhance your learning experience and ensure academic success.",
          },
          {
            title: "Flexible Learning Options",
            description:
              "Choose from online courses, one-on-one tutoring, group sessions, or self-paced learning. We adapt to your schedule and learning preferences.",
          },
          {
            title: "Personalized Learning Approach",
            description:
              "Every student is unique. We tailor our teaching methods, pace, and content to match your learning style and help you achieve your academic goals.",
          },
          {
            title: "Affordable Education",
            description:
              "We offer high-quality education at competitive prices, making quality tutoring and courses accessible to students from all backgrounds.",
          },
          {
            title: "Proven Success Rate",
            description:
              "With 5000+ successful students and years of experience, we have a proven track record of helping students achieve academic excellence and reach their goals.",
          },
        ],
      },
      cards: {
        title: "What Our Students Say",
        description:
          "Hear from our successful students about their learning experience with us",
        showStars: true,
        backgroundColor: "white",
        items: [
          {
            quote:
              "The tutoring sessions were incredibly helpful! My tutor explained complex concepts in a way I could understand, and I improved my grades significantly. The practice quizzes and assessments really helped me prepare for my exams. Highly recommended!",
            author: "Sarah Johnson",
            role: "Student",
            company: "Computer Science Major",
          },
          {
            quote:
              "I enrolled in the Mathematics course and it completely transformed my understanding of the subject. The video lectures were clear, the assignments were challenging but manageable, and the instructor was always available to help. I went from struggling to excelling!",
            author: "Michael Chen",
            role: "Student",
            company: "Engineering Student",
          },
          {
            quote:
              "The FYP guidance service was a lifesaver! My tutor helped me from topic selection to final submission. The step-by-step support and regular feedback made the entire process much less stressful. I couldn't have completed my project without their help.",
            author: "Emily Davis",
            role: "Student",
            company: "Final Year Student",
          },
          {
            quote:
              "I've taken multiple courses here and each one has been excellent. The course materials are comprehensive, the instructors are knowledgeable and patient, and the platform is easy to use. The quizzes helped me track my progress and identify areas I needed to focus on.",
            author: "James Wilson",
            role: "Student",
            company: "Business Major",
          },
          {
            quote:
              "The one-on-one tutoring sessions were exactly what I needed. My tutor personalized the lessons to match my learning style and pace. I finally understood concepts that had been confusing me for months. The improvement in my grades speaks for itself!",
            author: "Olivia Martinez",
            role: "Student",
            company: "Science Student",
          },
        ],
      },
      "category-list": {
        title: "Subjects We Cover",
        description:
          "Explore our diverse range of subjects and academic disciplines",
        backgroundColor: "white",
        categories: [
          { icon: "📐", name: "Mathematics" },
          { icon: "🔬", name: "Science" },
          { icon: "💻", name: "Computer Science" },
          { icon: "📖", name: "Languages" },
          { icon: "📊", name: "Business" },
          { icon: "🎨", name: "Arts" },
        ],
      },
      about: {
        title: "About Us",
        description:
          "Learn more about our mission, values, and commitment to educational excellence",
        backgroundColor: "white",
        aboutText:
          "We are a leading educational platform dedicated to empowering students through quality courses, personalized tutoring, and comprehensive learning resources. With years of experience and a team of 200+ qualified instructors, we help students achieve academic excellence and reach their educational goals. Our commitment to student success, innovative teaching methods, and personalized learning approaches sets us apart in the education industry. We specialize in online courses, one-on-one tutoring, quizzes, assessments, FYP guidance, and study materials across various subjects, delivering education that makes a real impact on students' academic journeys.",
        aboutImage:
          "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/69521107000fadbdb2d0/view?project=694cc43b00225b94d30d",
        aboutLink: "/about",
        aboutLinkText: "Learn More About Us",
      },
      highlights: {
        title: "Highlights",
        description:
          "Key highlights and achievements",
        backgroundColor: "theme-bg-white-green-gradient",
        highlights: [
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/69521107000fadbdb2d0/view?project=694cc43b00225b94d30d",
            title: "Highlight 1",
            description:
              "Description for highlight 1",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/694e63f9000de0525ddc/view?project=694cc43b00225b94d30d",
            title: "Highlight 2",
            description:
              "Description for highlight 2",
          },
        ],
      },
      portfolio: {
        title: "Our Success Stories",
        description:
          "Explore our portfolio of successful projects and case studies that demonstrate our expertise and impact",
        backgroundColor: "white",
        projects: [
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/69521107000fadbdb2d0/view?project=694cc43b00225b94d30d",
            title: "Enterprise E-Commerce Platform",
            description:
              "A comprehensive e-commerce solution with advanced features including inventory management, payment processing, order tracking, and seamless user experience. Increased sales by 150% and improved customer satisfaction significantly.",
            technologies: ["React", "Node.js", "MongoDB", "Stripe", "AWS"],
            category: "Web Development",
            link: "/portfolio/ecommerce-platform",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/694e63f9000de0525ddc/view?project=694cc43b00225b94d30d",
            title: "Mobile Banking Application",
            description:
              "Secure and user-friendly mobile banking application for iOS and Android with biometric authentication, real-time transactions, and comprehensive financial management features. Served over 1 million users with 99.9% uptime.",
            technologies: ["React Native", "Firebase", "Stripe", "AWS"],
            category: "Mobile Apps",
            link: "/portfolio/mobile-banking",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/69521107000fadbdb2d0/view?project=694cc43b00225b94d30d",
            title: "Cloud Infrastructure Migration",
            description:
              "Successfully migrated enterprise infrastructure from on-premise to AWS cloud platform, reducing costs by 40% and improving scalability and performance. Zero downtime migration with comprehensive disaster recovery.",
            technologies: ["AWS", "Docker", "Kubernetes", "Terraform"],
            category: "Cloud Solutions",
            link: "/portfolio/cloud-migration",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/694e63f9000de0525ddc/view?project=694cc43b00225b94d30d",
            title: "Healthcare Management System",
            description:
              "Comprehensive healthcare management system with patient records, appointment scheduling, billing, and telemedicine capabilities. HIPAA compliant with advanced security features and seamless integration with existing systems.",
            technologies: ["React", "Python", "PostgreSQL", "AWS"],
            category: "Healthcare",
            link: "/portfolio/healthcare-system",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/69521107000fadbdb2d0/view?project=694cc43b00225b94d30d",
            title: "Fintech Payment Gateway",
            description:
              "Secure payment processing platform with support for multiple payment methods, fraud detection, and real-time analytics. Processed over $500M in transactions with 99.99% reliability and PCI DSS compliance.",
            technologies: ["Node.js", "PostgreSQL", "Redis", "AWS"],
            category: "Fintech",
            link: "/portfolio/payment-gateway",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/694e63f9000de0525ddc/view?project=694cc43b00225b94d30d",
            title: "AI-Powered Analytics Dashboard",
            description:
              "Advanced analytics dashboard with machine learning capabilities for predictive analytics, real-time data visualization, and actionable insights. Improved decision-making speed by 60% and increased operational efficiency.",
            technologies: ["React", "Python", "TensorFlow", "PostgreSQL"],
            category: "AI & Analytics",
            link: "/portfolio/analytics-dashboard",
          },
        ],
      },
      blog: {
        title: "Latest Insights & News",
        description:
          "Stay updated with our latest technology insights, tutorials, industry trends, and expert advice",
        backgroundColor: "white",
        posts: [
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/69521107000fadbdb2d0/view?project=694cc43b00225b94d30d",
            title: "10 Best Practices for Modern Web Development in 2024",
            excerpt:
              "Discover the essential best practices that every web developer should follow in 2024. Learn about performance optimization, security, accessibility, and modern development workflows that will elevate your projects.",
            author: "John Doe",
            date: "March 15, 2024",
            category: "Development",
            link: "/blog/web-development-best-practices",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/694e63f9000de0525ddc/view?project=694cc43b00225b94d30d",
            title: "Cloud Migration: A Complete Guide for Enterprises",
            excerpt:
              "Learn how to successfully migrate your infrastructure to the cloud with our comprehensive guide. Discover strategies, best practices, and common pitfalls to avoid during your cloud migration journey.",
            author: "Jane Smith",
            date: "March 10, 2024",
            category: "Cloud",
            link: "/blog/cloud-migration-guide",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/69521107000fadbdb2d0/view?project=694cc43b00225b94d30d",
            title: "Mobile App Security: Essential Practices for 2024",
            excerpt:
              "Essential security practices for mobile app development to protect user data and ensure compliance. Learn about encryption, authentication, secure coding practices, and how to build secure mobile applications.",
            author: "Mike Johnson",
            date: "March 5, 2024",
            category: "Security",
            link: "/blog/mobile-app-security",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/694e63f9000de0525ddc/view?project=694cc43b00225b94d30d",
            title: "The Future of AI in Software Development",
            excerpt:
              "Explore how artificial intelligence and machine learning are transforming software development. Discover AI-powered tools, automated testing, code generation, and the future of developer productivity.",
            author: "Sarah Lee",
            date: "February 28, 2024",
            category: "AI & ML",
            link: "/blog/ai-in-software-development",
          },
          {
            image:
              "https://cloud.appwrite.io/v1/storage/buckets/694cc45b003184dc8584/files/69521107000fadbdb2d0/view?project=694cc43b00225b94d30d",
            title: "DevOps Best Practices for Continuous Delivery",
            excerpt:
              "Master the art of continuous delivery with proven DevOps practices. Learn about CI/CD pipelines, infrastructure as code, monitoring, and how to achieve faster, more reliable deployments.",
            author: "David Park",
            date: "February 20, 2024",
            category: "DevOps",
            link: "/blog/devops-best-practices",
          },
        ],
      },
      process: {
        title: "How We Help You Learn",
        description:
          "A proven, structured approach that ensures successful learning outcomes and student satisfaction",
        backgroundColor: "white",
        steps: [
          {
            number: "1",
            icon: "📋",
            title: "Assessment & Planning",
            description:
              "We start by assessing your current knowledge, learning goals, and academic needs. We create a personalized learning plan, identify areas for improvement, and establish clear objectives to ensure a focused learning journey.",
          },
          {
            number: "2",
            icon: "📚",
            title: "Course Selection & Enrollment",
            description:
              "Choose from our comprehensive catalog of courses or opt for personalized tutoring. We help you select the right courses, subjects, and learning paths that align with your academic goals and schedule.",
          },
          {
            number: "3",
            icon: "👨‍🏫",
            title: "Learning & Instruction",
            description:
              "Engage with expert instructors through interactive lessons, video lectures, and one-on-one sessions. We use proven teaching methods, provide clear explanations, and adapt to your learning pace to ensure understanding.",
          },
          {
            number: "4",
            icon: "📝",
            title: "Practice & Assessment",
            description:
              "Reinforce learning through practice quizzes, assignments, and assessments. We provide immediate feedback, track your progress, and identify areas that need more attention to ensure mastery of concepts.",
          },
          {
            number: "5",
            icon: "🎯",
            title: "Review & Improvement",
            description:
              "Regular review sessions help consolidate learning and address any challenges. We provide detailed feedback, suggest improvements, and adjust teaching methods to optimize your learning experience.",
          },
          {
            number: "6",
            icon: "🏆",
            title: "Achievement & Support",
            description:
              "Celebrate your progress and achievements! We provide ongoing support, answer questions, offer additional resources, and help you maintain momentum throughout your academic journey.",
          },
        ],
      },
      faq: {
        title: "Frequently Asked Questions",
        description:
          "Find answers to common questions about our courses, tutoring services, and how we can help you succeed",
        backgroundColor: "white",
        faqs: [
          {
            question: "What courses and services do you offer?",
            answer:
              "We offer a comprehensive range of educational services including online courses, one-on-one tutoring, group sessions, practice quizzes, assessments, FYP (Final Year Project) guidance, and study materials. Our courses cover various subjects including Mathematics, Science, Computer Science, Languages, Business, and Arts. We also provide specialized services like exam preparation, assignment help, and academic counseling.",
          },
          {
            question: "How long are the courses?",
            answer:
              "Course duration varies depending on the subject and level. Short courses typically take 4-6 weeks, standard courses run for 8-12 weeks, while comprehensive programs can span 3-6 months. We also offer self-paced courses that you can complete at your own speed. Tutoring sessions are typically 1-2 hours and can be scheduled flexibly based on your availability.",
          },
          {
            question: "Do you provide ongoing support and help?",
            answer:
              "Yes, we offer comprehensive support throughout your learning journey. Our instructors are available to answer questions, provide feedback on assignments, and offer guidance. We also provide study materials, practice resources, and access to our learning community. For FYP guidance, we offer step-by-step support from topic selection to final submission.",
          },
          {
            question: "What subjects do you cover?",
            answer:
              "We cover a wide range of subjects including Mathematics (Algebra, Calculus, Statistics), Science (Physics, Chemistry, Biology), Computer Science (Programming, Data Structures, Algorithms), Languages (English, Spanish, French), Business (Accounting, Economics, Management), Arts (Literature, History, Fine Arts), and many more. We continuously expand our course catalog based on student demand.",
          },
          {
            question: "How do you ensure quality education?",
            answer:
              "We maintain high educational standards through qualified instructors, well-structured curriculum, regular assessments, and continuous improvement. All our instructors are subject matter experts with teaching experience. We use proven teaching methods, provide comprehensive materials, track student progress, and adapt our approach based on feedback to ensure effective learning outcomes.",
          },
          {
            question: "Can I get help with my assignments and projects?",
            answer:
              "Absolutely! We offer assignment help, project guidance, and FYP support. Our tutors can help you understand concepts, review your work, provide feedback, and guide you through complex projects. We focus on helping you learn and understand rather than just completing work, ensuring you gain the knowledge and skills needed for academic success.",
          },
          {
            question: "What is your pricing model?",
            answer:
              "We offer flexible pricing models including fixed-price projects, time and materials, and dedicated team models. Pricing depends on project scope, complexity, timeline, and team size. We provide transparent pricing with detailed estimates and regular budget updates. Contact us for a customized quote based on your specific requirements.",
          },
          {
            question: "Do you provide project management and communication?",
            answer:
              "Yes, every project is assigned a dedicated project manager who ensures clear communication, regular updates, and timely delivery. We use agile methodology with sprint planning, daily standups, and regular demos. We provide transparent reporting, use collaboration tools, and maintain open communication channels throughout the project lifecycle.",
          },
        ],
      },
      logos: {
        title: "Logos & Brands",
        description:
          "Brands and logos we work with",
        backgroundColor: "white",
        logos: [
          {
            logo: "https://saigontechnology.com/wp-content/uploads/Partner-logo-1.png",
            name: "Brand 1",
          },
          {
            logo: "https://saigontechnology.com/wp-content/uploads/Partner-logo-2.png",
            name: "Brand 2",
          },
        ],
      },
      tools: {
        title: "Learning Resources & Tools",
        description:
          "Educational tools, platforms, and resources we use to enhance your learning experience",
        backgroundColor: "theme-bg-white-green-gradient",
        tools: [
          { name: "Video Lectures", icon: "🎥" },
          { name: "Interactive Quizzes", icon: "📝" },
          { name: "Study Materials", icon: "📚" },
          { name: "Practice Tests", icon: "✏️" },
          { name: "Online Platform", icon: "💻" },
          { name: "Mobile App", icon: "📱" },
        ],
      },
    };
    return defaults[type] || {};
  };

  const resetForm = () => {
    const defaultContent = getDefaultContent("hero");
    setSectionForm({
      type: "hero",
      content: defaultContent,
      isActive: true,
    });
  };

  const updateContentField = (
    field: string,
    value: string | string[] | unknown
  ) => {
    setSectionForm({
      ...sectionForm,
      content: {
        ...sectionForm.content,
        [field]: value,
      },
    });
  };

  // Item list helpers
  const addItem = () => {
    const items = Array.isArray(sectionForm.content.items)
      ? [...sectionForm.content.items]
      : [];
    items.push({ title: "", description: "", icon: "" });
    updateContentField("items", items);
  };

  const updateItem = (index: number, field: string, value: string) => {
    const items = Array.isArray(sectionForm.content.items)
      ? [...sectionForm.content.items]
      : [];
    items[index] = { ...items[index], [field]: value };
    updateContentField("items", items);
  };

  const removeItem = (index: number) => {
    const items = Array.isArray(sectionForm.content.items)
      ? [...sectionForm.content.items]
      : [];
    items.splice(index, 1);
    updateContentField("items", items);
  };

  // Stats helpers
  const addStat = () => {
    const stats = Array.isArray(sectionForm.content.stats)
      ? [...sectionForm.content.stats]
      : [];
    stats.push({ number: "", title: "", description: "" });
    updateContentField("stats", stats);
  };

  const updateStat = (index: number, field: string, value: string) => {
    const stats = Array.isArray(sectionForm.content.stats)
      ? [...sectionForm.content.stats]
      : [];
    stats[index] = { ...stats[index], [field]: value };
    updateContentField("stats", stats);
  };

  const removeStat = (index: number) => {
    const stats = Array.isArray(sectionForm.content.stats)
      ? [...sectionForm.content.stats]
      : [];
    stats.splice(index, 1);
    updateContentField("stats", stats);
  };

  // Category list helpers
  const addCategory = () => {
    const categories = Array.isArray(sectionForm.content.categories)
      ? [...sectionForm.content.categories]
      : [];
    categories.push({ name: "", icon: "" });
    updateContentField("categories", categories);
  };

  const updateCategory = (index: number, field: string, value: string) => {
    const categories = Array.isArray(sectionForm.content.categories)
      ? [...sectionForm.content.categories]
      : [];
    categories[index] = { ...categories[index], [field]: value };
    updateContentField("categories", categories);
  };

  const removeCategory = (index: number) => {
    const categories = Array.isArray(sectionForm.content.categories)
      ? [...sectionForm.content.categories]
      : [];
    categories.splice(index, 1);
    updateContentField("categories", categories);
  };

  // Highlights helpers
  const addHighlight = () => {
    const highlights = Array.isArray(sectionForm.content.highlights)
      ? [...sectionForm.content.highlights]
      : [];
    highlights.push({ title: "", description: "", image: "" });
    updateContentField("highlights", highlights);
  };

  const updateHighlight = (index: number, field: string, value: string) => {
    const highlights = Array.isArray(sectionForm.content.highlights)
      ? [...sectionForm.content.highlights]
      : [];
    highlights[index] = { ...highlights[index], [field]: value };
    updateContentField("highlights", highlights);
  };

  const removeHighlight = (index: number) => {
    const highlights = Array.isArray(sectionForm.content.highlights)
      ? [...sectionForm.content.highlights]
      : [];
    highlights.splice(index, 1);
    updateContentField("highlights", highlights);
  };

  // Portfolio helpers
  const addProject = () => {
    const projects = Array.isArray(sectionForm.content.projects)
      ? [...sectionForm.content.projects]
      : [];
    projects.push({
      image: "",
      title: "",
      description: "",
      technologies: [],
      category: "",
      link: "",
    });
    updateContentField("projects", projects);
  };

  const updateProject = (
    index: number,
    field: string,
    value: string | string[]
  ) => {
    const projects = Array.isArray(sectionForm.content.projects)
      ? [...sectionForm.content.projects]
      : [];
    projects[index] = { ...projects[index], [field]: value };
    updateContentField("projects", projects);
  };

  const removeProject = (index: number) => {
    const projects = Array.isArray(sectionForm.content.projects)
      ? [...sectionForm.content.projects]
      : [];
    projects.splice(index, 1);
    updateContentField("projects", projects);
  };

  // Tools helpers
  const addTool = () => {
    const tools = Array.isArray(sectionForm.content.tools)
      ? [...sectionForm.content.tools]
      : [];
    tools.push({ name: "", icon: "" });
    updateContentField("tools", tools);
  };

  const updateTool = (index: number, field: string, value: string) => {
    const tools = Array.isArray(sectionForm.content.tools)
      ? [...sectionForm.content.tools]
      : [];
    tools[index] = { ...tools[index], [field]: value };
    updateContentField("tools", tools);
  };

  const removeTool = (index: number) => {
    const tools = Array.isArray(sectionForm.content.tools)
      ? [...sectionForm.content.tools]
      : [];
    tools.splice(index, 1);
    updateContentField("tools", tools);
  };

  // Logos helpers
  const addLogo = () => {
    const logos = Array.isArray(sectionForm.content.logos)
      ? [...sectionForm.content.logos]
      : [];
    logos.push({ logo: "", name: "" });
    updateContentField("logos", logos);
  };

  const updateLogo = (index: number, field: string, value: string) => {
    const logos = Array.isArray(sectionForm.content.logos)
      ? [...sectionForm.content.logos]
      : [];
    logos[index] = { ...logos[index], [field]: value };
    updateContentField("logos", logos);
  };

  const removeLogo = (index: number) => {
    const logos = Array.isArray(sectionForm.content.logos)
      ? [...sectionForm.content.logos]
      : [];
    logos.splice(index, 1);
    updateContentField("logos", logos);
  };

  // Blog helpers
  const addPost = () => {
    const posts = Array.isArray(sectionForm.content.posts)
      ? [...sectionForm.content.posts]
      : [];
    posts.push({
      image: "",
      title: "",
      excerpt: "",
      author: "",
      date: "",
      category: "",
      link: "",
    });
    updateContentField("posts", posts);
  };

  const updatePost = (index: number, field: string, value: string) => {
    const posts = Array.isArray(sectionForm.content.posts)
      ? [...sectionForm.content.posts]
      : [];
    posts[index] = { ...posts[index], [field]: value };
    updateContentField("posts", posts);
  };

  const removePost = (index: number) => {
    const posts = Array.isArray(sectionForm.content.posts)
      ? [...sectionForm.content.posts]
      : [];
    posts.splice(index, 1);
    updateContentField("posts", posts);
  };

  // Process helpers
  const addStep = () => {
    const steps = Array.isArray(sectionForm.content.steps)
      ? [...sectionForm.content.steps]
      : [];
    steps.push({ number: "", icon: "", title: "", description: "" });
    updateContentField("steps", steps);
  };

  const updateStep = (index: number, field: string, value: string) => {
    const steps = Array.isArray(sectionForm.content.steps)
      ? [...sectionForm.content.steps]
      : [];
    steps[index] = { ...steps[index], [field]: value };
    updateContentField("steps", steps);
  };

  const removeStep = (index: number) => {
    const steps = Array.isArray(sectionForm.content.steps)
      ? [...sectionForm.content.steps]
      : [];
    steps.splice(index, 1);
    updateContentField("steps", steps);
  };

  // FAQ helpers
  const addFAQ = () => {
    const faqs = Array.isArray(sectionForm.content.faqs)
      ? [...sectionForm.content.faqs]
      : [];
    faqs.push({ question: "", answer: "" });
    updateContentField("faqs", faqs);
  };

  const updateFAQ = (index: number, field: string, value: string) => {
    const faqs = Array.isArray(sectionForm.content.faqs)
      ? [...sectionForm.content.faqs]
      : [];
    faqs[index] = { ...faqs[index], [field]: value };
    updateContentField("faqs", faqs);
  };

  const removeFAQ = (index: number) => {
    const faqs = Array.isArray(sectionForm.content.faqs)
      ? [...sectionForm.content.faqs]
      : [];
    faqs.splice(index, 1);
    updateContentField("faqs", faqs);
  };

  // Create preview section object
  const previewSection = {
    _id: editingSection?._id || "preview",
    pageId: pageId,
    type: sectionForm.type,
    content: sectionForm.content,
    order: 0,
    isActive: sectionForm.isActive,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as unknown as ISection;

  if (loading) {
    return <Loader />;
  }

  if (!page) {
    return (
      <div className="p-8">
        <p>Page not found</p>
        <Link href="/admin" className="text-blue-600 hover:text-blue-800">
          ← Back to Admin
        </Link>
      </div>
    );
  }

  // Check if this is a contact page - show non-editable message
  const isContact = isContactPage(page.slug, page.title);
  if (isContact) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-6">
            <Link href="/admin" className="text-blue-600 hover:text-blue-800">
              ← Back to Admin
            </Link>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-4">
              {page.title}
            </h1>
            <div className="mt-6 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
              <div className="flex items-start gap-3">
                <svg
                  className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <div>
                  <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-100 mb-2">
                    Contact Page - Not Editable
                  </h3>
                  <p className="text-blue-800 dark:text-blue-200">
                    This is a custom contact page with a predefined layout. The
                    contact form and content are automatically generated and
                    cannot be edited through the section editor. To view the
                    page, visit{" "}
                    <a
                      href={`/${page.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-medium hover:text-blue-600"
                    >
                      /{page.slug}
                    </a>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // All pages use sections approach
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/admin" className="text-blue-600 hover:text-blue-800">
            ← Back to Admin
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-4">
            Sections for: {page.title}
          </h1>
        </div>

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Sections ({sections.length})
          </h2>
          <div className="flex gap-3">
            <button
              onClick={() => setShowPagePreview(!showPagePreview)}
              className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 flex items-center gap-2"
            >
              {showPagePreview ? <>Hide Preview</> : <>Preview Page</>}
            </button>
            <button
              onClick={() => {
                setEditingSection(null);
                resetForm();
                setShowSectionForm(true);
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              + Add Section
            </button>
          </div>
        </div>

        {showSectionForm && (
          <div className="mb-6 space-y-6">
            {/* Form Panel */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">
                  {editingSection ? "Edit" : "Add"} Section
                </h3>
                <button
                  onClick={() => {
                    setShowSectionForm(false);
                    setEditingSection(null);
                    resetForm();
                  }}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleSectionSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Type</label>
                  <select
                    value={sectionForm.type}
                    onChange={(e) => {
                      const newType = e.target.value as Section["type"];
                      const defaultContent = getDefaultContent(newType);
                      setSectionForm({
                        ...sectionForm,
                        type: newType,
                        content: defaultContent,
                      });
                    }}
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    required
                  >
                    <option value="hero">Hero</option>
                    <option value="item-list">Item List</option>
                    <option value="stats">Stats/Numbers</option>
                    <option value="category-list">Category List</option>
                    <option value="about">About Us</option>
                    <option value="highlights">Highlights</option>
                    <option value="cta">Call to Action (CTA)</option>
                    <option value="footer">Footer</option>
                    <option value="features">Features</option>
                    <option value="cards">Cards</option>
                    <option value="portfolio">Portfolio/Case Studies</option>
                    <option value="tools">Tools/Stack</option>
                    <option value="blog">Blog/Resources</option>
                    <option value="process">Process/Methodology</option>
                    <option value="faq">FAQ</option>
                    <option value="logos">Logos/Brands</option>
                  </select>
                </div>

                {/* Common Fields */}
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={sectionForm.content.title || ""}
                    onChange={(e) =>
                      updateContentField("title", e.target.value)
                    }
                    className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  />
                </div>

                {(sectionForm.type === "hero" ||
                  sectionForm.type === "item-list" ||
                  sectionForm.type === "stats" ||
                  sectionForm.type === "category-list" ||
                  sectionForm.type === "about" ||
                  sectionForm.type === "highlights" ||
                  sectionForm.type === "cta" ||
                  sectionForm.type === "features" ||
                  sectionForm.type === "cards" ||
                  sectionForm.type === "portfolio" ||
                  sectionForm.type === "tools" ||
                  sectionForm.type === "blog" ||
                  sectionForm.type === "process" ||
                  sectionForm.type === "faq") && (
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Description
                    </label>
                    <textarea
                      value={sectionForm.content.description || ""}
                      onChange={(e) =>
                        updateContentField("description", e.target.value)
                      }
                      rows={3}
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    />
                  </div>
                )}

                {/* Background Color - for all sections except hero */}
                {sectionForm.type !== "hero" && (
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      Background Color
                    </label>
                    <select
                      value={
                        (sectionForm.content.backgroundColor as string) || ""
                      }
                      onChange={(e) =>
                        updateContentField("backgroundColor", e.target.value)
                      }
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    >
                      <option value="">Use Default</option>
                      <option value="white">White</option>
                      <option value="theme-bg-white-green-gradient">
                        White-Green Gradient
                      </option>
                    </select>
                    <p className="text-xs text-gray-500 mt-1">
                      Select background color for this section. Defaults are set
                      per section type.
                    </p>
                  </div>
                )}

                {/* Hero-specific fields */}
                {sectionForm.type === "hero" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Subtitle
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.subtitle || ""}
                        onChange={(e) =>
                          updateContentField("subtitle", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                    </div>
                    <FileUpload
                      label="Background Image"
                      value={
                        (sectionForm.content.backgroundImage as string) || ""
                      }
                      onChange={(url) =>
                        updateContentField("backgroundImage", url)
                      }
                      type="image"
                      folder="hero-backgrounds"
                    />
                    <FileUpload
                      label="Background Video"
                      value={
                        (sectionForm.content.backgroundVideo as string) || ""
                      }
                      onChange={(url) =>
                        updateContentField("backgroundVideo", url)
                      }
                      type="video"
                      folder="hero-backgrounds"
                      accept="video/mp4,video/webm"
                    />
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Background Opacity (0-1)
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="1"
                        step="0.1"
                        placeholder="0.3"
                        value={
                          (sectionForm.content.backgroundOpacity as number) ||
                          0.3
                        }
                        onChange={(e) =>
                          updateContentField(
                            "backgroundOpacity",
                            parseFloat(e.target.value) || 0.3
                          )
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Opacity for background image/video (0 = transparent, 1 =
                        fully opaque). Default: 0.3
                      </p>
                    </div>
                  </>
                )}

                {/* Item list-specific fields */}
                {sectionForm.type === "item-list" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Items
                      </label>
                      <button
                        type="button"
                        onClick={addItem}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Item
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.items) &&
                      sectionForm.content.items.map((item, index) => (
                        <div
                          key={index}
                          className="mb-4 p-3 border rounded-md dark:border-gray-600"
                        >
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">
                              Item {index + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeItem(index)}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              Remove
                            </button>
                          </div>
                          <IconUpload
                            label="Icon (Emoji, URL, or Image)"
                            value={item.icon || ""}
                            onChange={(value) =>
                              updateItem(index, "icon", value)
                            }
                            folder="item-icons"
                            placeholder="📱 or https://example.com/icon.png or upload image"
                          />
                          <input
                            type="text"
                            placeholder="Title"
                            value={item.title}
                            onChange={(e) =>
                              updateItem(index, "title", e.target.value)
                            }
                            className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            required
                          />
                          <textarea
                            placeholder="Description"
                            value={item.description}
                            onChange={(e) =>
                              updateItem(
                                index,
                                "description",
                                e.target.value
                              )
                            }
                            rows={3}
                            className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            required
                          />
                        </div>
                      ))}
                  </div>
                )}

                {/* Stats-specific fields */}
                {sectionForm.type === "stats" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Statistics
                      </label>
                      <button
                        type="button"
                        onClick={addStat}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Stat
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.stats) &&
                      sectionForm.content.stats.map((stat, index) => (
                        <div
                          key={index}
                          className="mb-4 p-3 border rounded-md dark:border-gray-600"
                        >
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">
                              Stat {index + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeStat(index)}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              Remove
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Number (e.g., 250+)"
                            value={stat.number}
                            onChange={(e) =>
                              updateStat(index, "number", e.target.value)
                            }
                            className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            required
                          />
                          <input
                            type="text"
                            placeholder="Title"
                            value={stat.title}
                            onChange={(e) =>
                              updateStat(index, "title", e.target.value)
                            }
                            className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            required
                          />
                          <textarea
                            placeholder="Description"
                            value={stat.description}
                            onChange={(e) =>
                              updateStat(index, "description", e.target.value)
                            }
                            rows={3}
                            className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            required
                          />
                        </div>
                      ))}
                  </div>
                )}

                {/* CTA-specific fields */}
                {sectionForm.type === "cta" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Button Text
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.buttonText || ""}
                        onChange={(e) =>
                          updateContentField("buttonText", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        placeholder="Get Started"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Button Link
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.buttonLink || ""}
                        onChange={(e) =>
                          updateContentField("buttonLink", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        placeholder="/contact"
                      />
                    </div>
                  </>
                )}

                {/* Category list-specific fields */}
                {sectionForm.type === "category-list" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Categories
                      </label>
                      <button
                        type="button"
                        onClick={addCategory}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Category
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.categories) &&
                      sectionForm.content.categories.map((category, index) => (
                        <div
                          key={index}
                          className="mb-4 p-3 border rounded-md dark:border-gray-600"
                        >
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-medium">
                              Category {index + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeCategory(index)}
                              className="text-red-600 hover:text-red-800 text-sm"
                            >
                              Remove
                            </button>
                          </div>
                          <IconUpload
                            label="Icon (Emoji, URL, or Image)"
                            value={category.icon || ""}
                            onChange={(value) =>
                              updateCategory(index, "icon", value)
                            }
                            folder="category-icons"
                            placeholder="🏠 or https://example.com/icon.png or upload image"
                          />
                          <input
                            type="text"
                            placeholder="Category Name"
                            value={category.name}
                            onChange={(e) =>
                              updateCategory(index, "name", e.target.value)
                            }
                            className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            required
                          />
                        </div>
                      ))}
                  </div>
                )}

                {/* About-specific fields */}
                {sectionForm.type === "about" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        About Text
                      </label>
                      <textarea
                        value={sectionForm.content.aboutText || ""}
                        onChange={(e) =>
                          updateContentField("aboutText", e.target.value)
                        }
                        rows={8}
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        placeholder="About us content (plain text only)"
                      />
                    </div>
                    <FileUpload
                      label="About Image"
                      value={(sectionForm.content.aboutImage as string) || ""}
                      onChange={(url) => updateContentField("aboutImage", url)}
                      type="image"
                      folder="about-images"
                    />
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Link Text
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.aboutLinkText || ""}
                        onChange={(e) =>
                          updateContentField("aboutLinkText", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        placeholder="Learn more about us"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Link URL
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.aboutLink || ""}
                        onChange={(e) =>
                          updateContentField("aboutLink", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        placeholder="/about"
                      />
                    </div>
                  </>
                )}

                {/* Highlights-specific fields */}
                {sectionForm.type === "highlights" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Highlights
                      </label>
                      <button
                        type="button"
                        onClick={addHighlight}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Highlight
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.highlights) &&
                      sectionForm.content.highlights.map(
                        (highlight, index) => (
                          <div
                            key={index}
                            className="mb-4 p-3 border rounded-md dark:border-gray-600"
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">
                                Highlight {index + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeHighlight(index)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                Remove
                              </button>
                            </div>
                            <FileUpload
                              label="Highlight Image"
                              value={highlight.image || ""}
                              onChange={(url) =>
                                updateHighlight(index, "image", url)
                              }
                              type="image"
                              folder="highlights"
                              className="mb-2"
                            />
                            <input
                              type="text"
                              placeholder="Title"
                              value={highlight.title}
                              onChange={(e) =>
                                updateHighlight(
                                  index,
                                  "title",
                                  e.target.value
                                )
                              }
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                            <textarea
                              placeholder="Description"
                              value={highlight.description}
                              onChange={(e) =>
                                updateHighlight(
                                  index,
                                  "description",
                                  e.target.value
                                )
                              }
                              rows={4}
                              className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                          </div>
                        )
                      )}
                  </div>
                )}

                {/* Footer-specific fields */}
                {sectionForm.type === "footer" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Company Name
                      </label>
                      <input
                        type="text"
                        value={
                          (sectionForm.content.companyName as string) || ""
                        }
                        onChange={(e) =>
                          updateContentField("companyName", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Company Description
                      </label>
                      <textarea
                        value={
                          (sectionForm.content.companyDescription as string) ||
                          ""
                        }
                        onChange={(e) =>
                          updateContentField(
                            "companyDescription",
                            e.target.value
                          )
                        }
                        rows={3}
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Email
                        </label>
                        <input
                          type="email"
                          value={(sectionForm.content.email as string) || ""}
                          onChange={(e) =>
                            updateContentField("email", e.target.value)
                          }
                          className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Phone
                        </label>
                        <input
                          type="text"
                          value={(sectionForm.content.phone as string) || ""}
                          onChange={(e) =>
                            updateContentField("phone", e.target.value)
                          }
                          className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Address
                      </label>
                      <input
                        type="text"
                        value={(sectionForm.content.address as string) || ""}
                        onChange={(e) =>
                          updateContentField("address", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Facebook URL
                        </label>
                        <input
                          type="url"
                          value={(sectionForm.content.facebook as string) || ""}
                          onChange={(e) =>
                            updateContentField("facebook", e.target.value)
                          }
                          className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          Twitter URL
                        </label>
                        <input
                          type="url"
                          value={(sectionForm.content.twitter as string) || ""}
                          onChange={(e) =>
                            updateContentField("twitter", e.target.value)
                          }
                          className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          LinkedIn URL
                        </label>
                        <input
                          type="url"
                          value={(sectionForm.content.linkedin as string) || ""}
                          onChange={(e) =>
                            updateContentField("linkedin", e.target.value)
                          }
                          className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">
                          GitHub URL
                        </label>
                        <input
                          type="url"
                          value={(sectionForm.content.github as string) || ""}
                          onChange={(e) =>
                            updateContentField("github", e.target.value)
                          }
                          className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium">
                          Quick Links
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const links = Array.isArray(
                              sectionForm.content.quickLinks
                            )
                              ? [...sectionForm.content.quickLinks]
                              : [];
                            links.push({ title: "", href: "" });
                            updateContentField("quickLinks", links);
                          }}
                          className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                        >
                          + Add Link
                        </button>
                      </div>
                      {Array.isArray(sectionForm.content.quickLinks) &&
                        sectionForm.content.quickLinks.map(
                          (
                            link: { title: string; href: string },
                            index: number
                          ) => (
                            <div
                              key={index}
                              className="mb-4 p-3 border rounded-md dark:border-gray-600"
                            >
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">
                                  Link {index + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const links = Array.isArray(
                                      sectionForm.content.quickLinks
                                    )
                                      ? [...sectionForm.content.quickLinks]
                                      : [];
                                    links.splice(index, 1);
                                    updateContentField("quickLinks", links);
                                  }}
                                  className="text-red-600 hover:text-red-800 text-sm"
                                >
                                  Remove
                                </button>
                              </div>
                              <input
                                type="text"
                                placeholder="Link Title"
                                value={link.title || ""}
                                onChange={(e) => {
                                  const links = Array.isArray(
                                    sectionForm.content.quickLinks
                                  )
                                    ? [...sectionForm.content.quickLinks]
                                    : [];
                                  links[index] = {
                                    ...links[index],
                                    title: e.target.value,
                                  };
                                  updateContentField("quickLinks", links);
                                }}
                                className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <input
                                type="text"
                                placeholder="Link URL"
                                value={link.href || ""}
                                onChange={(e) => {
                                  const links = Array.isArray(
                                    sectionForm.content.quickLinks
                                  )
                                    ? [...sectionForm.content.quickLinks]
                                    : [];
                                  links[index] = {
                                    ...links[index],
                                    href: e.target.value,
                                  };
                                  updateContentField("quickLinks", links);
                                }}
                                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                            </div>
                          )
                        )}
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium">
                          Services Links
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const services = Array.isArray(
                              sectionForm.content.footerServices
                            )
                              ? [...sectionForm.content.footerServices]
                              : [];
                            services.push({ title: "", href: "" });
                            updateContentField("footerServices", services);
                          }}
                          className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                        >
                          + Add Service
                        </button>
                      </div>
                      {Array.isArray(sectionForm.content.footerServices) &&
                        sectionForm.content.footerServices.map(
                          (
                            service: { title: string; href: string },
                            index: number
                          ) => (
                            <div
                              key={index}
                              className="mb-4 p-3 border rounded-md dark:border-gray-600"
                            >
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">
                                  Service {index + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const services = Array.isArray(
                                      sectionForm.content.footerServices
                                    )
                                      ? [...sectionForm.content.footerServices]
                                      : [];
                                    services.splice(index, 1);
                                    updateContentField(
                                      "footerServices",
                                      services
                                    );
                                  }}
                                  className="text-red-600 hover:text-red-800 text-sm"
                                >
                                  Remove
                                </button>
                              </div>
                              <input
                                type="text"
                                placeholder="Service Title"
                                value={service.title || ""}
                                onChange={(e) => {
                                  const services = Array.isArray(
                                    sectionForm.content.footerServices
                                  )
                                    ? [...sectionForm.content.footerServices]
                                    : [];
                                  services[index] = {
                                    ...services[index],
                                    title: e.target.value,
                                  };
                                  updateContentField(
                                    "footerServices",
                                    services
                                  );
                                }}
                                className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <input
                                type="text"
                                placeholder="Service URL"
                                value={service.href || ""}
                                onChange={(e) => {
                                  const services = Array.isArray(
                                    sectionForm.content.footerServices
                                  )
                                    ? [...sectionForm.content.footerServices]
                                    : [];
                                  services[index] = {
                                    ...services[index],
                                    href: e.target.value,
                                  };
                                  updateContentField(
                                    "footerServices",
                                    services
                                  );
                                }}
                                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                            </div>
                          )
                        )}
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Newsletter Text
                      </label>
                      <textarea
                        value={
                          (sectionForm.content.newsletterText as string) || ""
                        }
                        onChange={(e) =>
                          updateContentField("newsletterText", e.target.value)
                        }
                        rows={2}
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        placeholder="Subscribe to our newsletter..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Newsletter Button Text
                      </label>
                      <input
                        type="text"
                        value={
                          (sectionForm.content
                            .newsletterButtonText as string) || ""
                        }
                        onChange={(e) =>
                          updateContentField(
                            "newsletterButtonText",
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        placeholder="Subscribe"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Copyright Text
                      </label>
                      <input
                        type="text"
                        value={
                          (sectionForm.content.copyrightText as string) || ""
                        }
                        onChange={(e) =>
                          updateContentField("copyrightText", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                        placeholder="Leave empty for default"
                      />
                    </div>
                  </>
                )}

                {/* Features specific fields */}
                {sectionForm.type === "features" && (
                  <>
                    <FileUpload
                      label="Feature Image"
                      value={(sectionForm.content.image as string) || ""}
                      onChange={(url) => updateContentField("image", url)}
                      type="image"
                      folder="features"
                    />
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium">
                          Features
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const features = Array.isArray(
                              sectionForm.content.features
                            )
                              ? [...sectionForm.content.features]
                              : [];
                            features.push({ title: "", description: "" });
                            updateContentField("features", features);
                          }}
                          className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                        >
                          + Add Feature
                        </button>
                      </div>
                      {Array.isArray(sectionForm.content.features) &&
                        sectionForm.content.features.map(
                          (
                            feature: { title: string; description: string },
                            index: number
                          ) => (
                            <div
                              key={index}
                              className="mb-4 p-3 border rounded-md dark:border-gray-600"
                            >
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">
                                  Feature {index + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const features = Array.isArray(
                                      sectionForm.content.features
                                    )
                                      ? [...sectionForm.content.features]
                                      : [];
                                    features.splice(index, 1);
                                    updateContentField("features", features);
                                  }}
                                  className="text-red-600 hover:text-red-800 text-sm"
                                >
                                  Remove
                                </button>
                              </div>
                              <input
                                type="text"
                                placeholder="Feature Title"
                                value={feature.title || ""}
                                onChange={(e) => {
                                  const features = Array.isArray(
                                    sectionForm.content.features
                                  )
                                    ? [...sectionForm.content.features]
                                    : [];
                                  features[index] = {
                                    ...features[index],
                                    title: e.target.value,
                                  };
                                  updateContentField("features", features);
                                }}
                                className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <textarea
                                placeholder="Feature Description"
                                value={feature.description || ""}
                                onChange={(e) => {
                                  const features = Array.isArray(
                                    sectionForm.content.features
                                  )
                                    ? [...sectionForm.content.features]
                                    : [];
                                  features[index] = {
                                    ...features[index],
                                    description: e.target.value,
                                  };
                                  updateContentField("features", features);
                                }}
                                rows={3}
                                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                            </div>
                          )
                        )}
                    </div>
                  </>
                )}

                {/* Cards specific fields */}
                {sectionForm.type === "cards" && (
                  <>
                    <div>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={sectionForm.content.showStars !== false}
                          onChange={(e) =>
                            updateContentField("showStars", e.target.checked)
                          }
                          className="mr-2"
                        />
                        <span className="text-sm">Show Star Rating</span>
                      </label>
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="block text-sm font-medium">
                          Items
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            const items = Array.isArray(
                              sectionForm.content.items
                            )
                              ? [...sectionForm.content.items]
                              : [];
                            items.push({
                              quote: "",
                              author: "",
                              role: "",
                              company: "",
                            } as any);
                            updateContentField("items", items);
                          }}
                          className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                        >
                          + Add Item
                        </button>
                      </div>
                      {Array.isArray(sectionForm.content.items) &&
                        sectionForm.content.items.map(
                          (
                            item: any,
                            index: number
                          ) => (
                            <div
                              key={index}
                              className="mb-4 p-3 border rounded-md dark:border-gray-600"
                            >
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm font-medium">
                                  Item {index + 1}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const items = Array.isArray(
                                      sectionForm.content.items
                                    )
                                      ? [...sectionForm.content.items]
                                      : [];
                                    items.splice(index, 1);
                                    updateContentField("items", items);
                                  }}
                                  className="text-red-600 hover:text-red-800 text-sm"
                                >
                                  Remove
                                </button>
                              </div>
                              <textarea
                                placeholder="Quote/Content"
                                value={(item as any).quote || ""}
                                onChange={(e) => {
                                  const items = Array.isArray(
                                    sectionForm.content.items
                                  )
                                    ? [...sectionForm.content.items]
                                    : [];
                                  items[index] = {
                                    ...items[index],
                                    quote: e.target.value,
                                  } as any;
                                  updateContentField("items", items);
                                }}
                                rows={3}
                                className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <input
                                type="text"
                                placeholder="Author Name"
                                value={(item as any).author || ""}
                                onChange={(e) => {
                                  const items = Array.isArray(
                                    sectionForm.content.items
                                  )
                                    ? [...sectionForm.content.items]
                                    : [];
                                  items[index] = {
                                    ...items[index],
                                    author: e.target.value,
                                  } as any;
                                  updateContentField("items", items);
                                }}
                                className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <input
                                type="text"
                                placeholder="Role (Optional)"
                                value={(item as any).role || ""}
                                onChange={(e) => {
                                  const items = Array.isArray(
                                    sectionForm.content.items
                                  )
                                    ? [...sectionForm.content.items]
                                    : [];
                                  items[index] = {
                                    ...items[index],
                                    role: e.target.value,
                                  } as any;
                                  updateContentField("items", items);
                                }}
                                className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <input
                                type="text"
                                placeholder="Company (Optional)"
                                value={(item as any).company || ""}
                                onChange={(e) => {
                                  const items = Array.isArray(
                                    sectionForm.content.items
                                  )
                                    ? [...sectionForm.content.items]
                                    : [];
                                  items[index] = {
                                    ...items[index],
                                    company: e.target.value,
                                  } as any;
                                  updateContentField("items", items);
                                }}
                                className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                            </div>
                          )
                        )}
                    </div>
                  </>
                )}

                {/* Portfolio specific fields */}
                {sectionForm.type === "portfolio" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Projects
                      </label>
                      <button
                        type="button"
                        onClick={addProject}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Project
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.projects) &&
                      sectionForm.content.projects.map(
                        (
                          project: {
                            image?: string;
                            title?: string;
                            description?: string;
                            technologies?: string[];
                            category?: string;
                            link?: string;
                          },
                          index: number
                        ) => (
                          <div
                            key={index}
                            className="mb-4 p-3 border rounded-md dark:border-gray-600"
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">
                                Project {index + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeProject(index)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                Remove
                              </button>
                            </div>
                            <FileUpload
                              label="Project Image"
                              value={project.image || ""}
                              onChange={(url) =>
                                updateProject(index, "image", url)
                              }
                              type="image"
                              folder="portfolio"
                              className="mb-2"
                            />
                            <input
                              type="text"
                              placeholder="Title"
                              value={project.title || ""}
                              onChange={(e) =>
                                updateProject(index, "title", e.target.value)
                              }
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                            <textarea
                              placeholder="Description"
                              value={project.description || ""}
                              onChange={(e) =>
                                updateProject(
                                  index,
                                  "description",
                                  e.target.value
                                )
                              }
                              rows={3}
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                            <input
                              type="text"
                              placeholder="Category (e.g., Web Development)"
                              value={project.category || ""}
                              onChange={(e) =>
                                updateProject(index, "category", e.target.value)
                              }
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                            <input
                              type="text"
                              placeholder="Technologies (comma-separated, e.g., React, Node.js)"
                              value={
                                Array.isArray(project.technologies)
                                  ? project.technologies.join(", ")
                                  : ""
                              }
                              onChange={(e) =>
                                updateProject(
                                  index,
                                  "technologies",
                                  e.target.value
                                    .split(",")
                                    .map((t) => t.trim())
                                    .filter((t) => t)
                                )
                              }
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                            <input
                              type="text"
                              placeholder="Link URL"
                              value={project.link || ""}
                              onChange={(e) =>
                                updateProject(index, "link", e.target.value)
                              }
                              className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                          </div>
                        )
                      )}
                  </div>
                )}

                {/* Tools specific fields */}
                {sectionForm.type === "tools" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Tools
                      </label>
                      <button
                        type="button"
                        onClick={addTool}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Tool
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.tools) &&
                      sectionForm.content.tools.map(
                        (
                          tool: {
                            name?: string;
                            icon?: string;
                          },
                          index: number
                        ) => (
                          <div
                            key={index}
                            className="mb-4 p-3 border rounded-md dark:border-gray-600"
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">
                                Tool {index + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeTool(index)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                Remove
                              </button>
                            </div>
                            <input
                              type="text"
                              placeholder="Tool Name (optional)"
                              value={tool.name || ""}
                              onChange={(e) =>
                                updateTool(index, "name", e.target.value)
                              }
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                            <IconUpload
                              label="Icon (Image URL, Emoji, or Upload)"
                              value={tool.icon || ""}
                              onChange={(value) =>
                                updateTool(index, "icon", value)
                              }
                              folder="tools"
                              placeholder="🚀 or https://example.com/icon.png or upload image"
                            />
                          </div>
                        )
                      )}
                  </div>
                )}

                {/* Logos specific fields */}
                {sectionForm.type === "logos" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Logos
                      </label>
                      <button
                        type="button"
                        onClick={addLogo}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Logo
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.logos) &&
                      sectionForm.content.logos.map(
                        (
                          logo: {
                            logo?: string;
                            name?: string;
                          },
                          index: number
                        ) => (
                          <div
                            key={index}
                            className="mb-4 p-3 border rounded-md dark:border-gray-600"
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">
                                Logo {index + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeLogo(index)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                Remove
                              </button>
                            </div>
                            <IconUpload
                              label="Logo (Image URL, Emoji, or Upload)"
                              value={logo.logo || ""}
                              onChange={(value) =>
                                updateLogo(index, "logo", value)
                              }
                              folder="logos"
                              placeholder="🚀 or https://example.com/logo.png or upload image"
                            />
                            <input
                              type="text"
                              placeholder="Name (optional)"
                              value={logo.name || ""}
                              onChange={(e) =>
                                updateLogo(index, "name", e.target.value)
                              }
                              className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                            />
                          </div>
                        )
                      )}
                  </div>
                )}

                {/* Blog specific fields */}
                {sectionForm.type === "blog" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Blog Posts
                      </label>
                      <button
                        type="button"
                        onClick={addPost}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Post
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.posts) &&
                      sectionForm.content.posts.map(
                        (
                          post: {
                            image?: string;
                            title?: string;
                            excerpt?: string;
                            author?: string;
                            date?: string;
                            category?: string;
                            link?: string;
                          },
                          index: number
                        ) => (
                          <div
                            key={index}
                            className="mb-4 p-3 border rounded-md dark:border-gray-600"
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">
                                Post {index + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removePost(index)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                Remove
                              </button>
                            </div>
                            <FileUpload
                              label="Post Image"
                              value={post.image || ""}
                              onChange={(url) =>
                                updatePost(index, "image", url)
                              }
                              type="image"
                              folder="blog"
                              className="mb-2"
                            />
                            <input
                              type="text"
                              placeholder="Title"
                              value={post.title || ""}
                              onChange={(e) =>
                                updatePost(index, "title", e.target.value)
                              }
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                            <textarea
                              placeholder="Excerpt"
                              value={post.excerpt || ""}
                              onChange={(e) =>
                                updatePost(index, "excerpt", e.target.value)
                              }
                              rows={3}
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                            <div className="grid grid-cols-2 gap-2 mb-2">
                              <input
                                type="text"
                                placeholder="Author"
                                value={post.author || ""}
                                onChange={(e) =>
                                  updatePost(index, "author", e.target.value)
                                }
                                className="px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <input
                                type="text"
                                placeholder="Date (e.g., March 15, 2024)"
                                value={post.date || ""}
                                onChange={(e) =>
                                  updatePost(index, "date", e.target.value)
                                }
                                className="px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              <input
                                type="text"
                                placeholder="Category"
                                value={post.category || ""}
                                onChange={(e) =>
                                  updatePost(index, "category", e.target.value)
                                }
                                className="px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <input
                                type="text"
                                placeholder="Link URL"
                                value={post.link || ""}
                                onChange={(e) =>
                                  updatePost(index, "link", e.target.value)
                                }
                                className="px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                            </div>
                          </div>
                        )
                      )}
                  </div>
                )}

                {/* Process specific fields */}
                {sectionForm.type === "process" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">
                        Process Steps
                      </label>
                      <button
                        type="button"
                        onClick={addStep}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add Step
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.steps) &&
                      sectionForm.content.steps.map(
                        (
                          step: {
                            number?: string;
                            icon?: string;
                            title?: string;
                            description?: string;
                          },
                          index: number
                        ) => (
                          <div
                            key={index}
                            className="mb-4 p-3 border rounded-md dark:border-gray-600"
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">
                                Step {index + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeStep(index)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                Remove
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-2 mb-2">
                              <input
                                type="text"
                                placeholder="Number (e.g., 1)"
                                value={step.number || ""}
                                onChange={(e) =>
                                  updateStep(index, "number", e.target.value)
                                }
                                className="px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              />
                              <div>
                                <IconUpload
                                  label="Icon (Emoji, URL, or Upload)"
                                  value={step.icon || ""}
                                  onChange={(value) =>
                                    updateStep(index, "icon", value)
                                  }
                                  folder="process-icons"
                                  placeholder="📋 or https://example.com/icon.png or upload image"
                                  className="w-full"
                                />
                              </div>
                            </div>
                            <input
                              type="text"
                              placeholder="Title"
                              value={step.title || ""}
                              onChange={(e) =>
                                updateStep(index, "title", e.target.value)
                              }
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                            <textarea
                              placeholder="Description"
                              value={step.description || ""}
                              onChange={(e) =>
                                updateStep(index, "description", e.target.value)
                              }
                              rows={3}
                              className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                          </div>
                        )
                      )}
                  </div>
                )}

                {/* FAQ specific fields */}
                {sectionForm.type === "faq" && (
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <label className="block text-sm font-medium">FAQs</label>
                      <button
                        type="button"
                        onClick={addFAQ}
                        className="text-sm bg-green-600 text-white px-2 py-1 rounded hover:bg-green-700"
                      >
                        + Add FAQ
                      </button>
                    </div>
                    {Array.isArray(sectionForm.content.faqs) &&
                      sectionForm.content.faqs.map(
                        (
                          faq: {
                            question?: string;
                            answer?: string;
                          },
                          index: number
                        ) => (
                          <div
                            key={index}
                            className="mb-4 p-3 border rounded-md dark:border-gray-600"
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-medium">
                                FAQ {index + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeFAQ(index)}
                                className="text-red-600 hover:text-red-800 text-sm"
                              >
                                Remove
                              </button>
                            </div>
                            <input
                              type="text"
                              placeholder="Question"
                              value={faq.question || ""}
                              onChange={(e) =>
                                updateFAQ(index, "question", e.target.value)
                              }
                              className="w-full mb-2 px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                            <textarea
                              placeholder="Answer"
                              value={faq.answer || ""}
                              onChange={(e) =>
                                updateFAQ(index, "answer", e.target.value)
                              }
                              rows={4}
                              className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                              required
                            />
                          </div>
                        )
                      )}
                  </div>
                )}

                {/* Button fields for Hero */}
                {sectionForm.type === "hero" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Primary Button Text
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.buttonText || ""}
                        onChange={(e) =>
                          updateContentField("buttonText", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Primary Button Link
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.buttonLink || ""}
                        onChange={(e) =>
                          updateContentField("buttonLink", e.target.value)
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Secondary Button Text
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.secondaryButtonText || ""}
                        onChange={(e) =>
                          updateContentField(
                            "secondaryButtonText",
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">
                        Secondary Button Link
                      </label>
                      <input
                        type="text"
                        value={sectionForm.content.secondaryButtonLink || ""}
                        onChange={(e) =>
                          updateContentField(
                            "secondaryButtonLink",
                            e.target.value
                          )
                        }
                        className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      />
                    </div>
                  </>
                )}

                {/* Note: Colors are predefined and match the homepage theme */}
                <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                  <p className="text-sm text-blue-800 dark:text-blue-200">
                    <strong>Theme:</strong> Section colors are automatically set
                    to match the homepage theme. Dark sections use the gradient
                    background, light sections use white background.
                  </p>
                </div>

                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      checked={sectionForm.isActive}
                      onChange={(e) =>
                        setSectionForm({
                          ...sectionForm,
                          isActive: e.target.checked,
                        })
                      }
                      className="mr-2"
                    />
                    <span className="text-sm">Section is active</span>
                  </label>
                </div>

                <div className="flex space-x-2 pt-4">
                  <button
                    type="submit"
                    className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
                  >
                    {editingSection ? "Update" : "Create"} Section
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSectionForm(false);
                      setEditingSection(null);
                      resetForm();
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>

            {/* Preview Panel - Moved to Bottom */}
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
              <h3 className="text-xl font-semibold mb-4">Live Preview</h3>
              <div className="border-2 border-[#ebded5] rounded-lg overflow-hidden">
                <div className="min-h-[400px] max-h-[800px] overflow-y-auto" style={{ backgroundColor: "#f7f2ed" }}>
                  <SectionRenderer section={previewSection} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Sections List */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {sections.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-4 text-center text-gray-500"
                  >
                    No sections yet. Click &quot;Add Section&quot; to get
                    started.
                  </td>
                </tr>
              ) : (
                sections.map((section, index) => (
                  <tr key={section._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => moveSection(index, "up")}
                          disabled={index === 0}
                          className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                          title="Move up"
                        >
                          ↑
                        </button>
                        <span className="text-sm text-gray-900 dark:text-white">
                          {section.order}
                        </span>
                        <button
                          onClick={() => moveSection(index, "down")}
                          disabled={index === sections.length - 1}
                          className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                          title="Move down"
                        >
                          ↓
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white capitalize">
                      {section.type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {section.content?.title || "-"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          section.isActive
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {section.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => editSection(section)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteSection(section._id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Full Page Preview - At the very bottom */}
        {showPagePreview && (
          <div className="mt-6 bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                Full Page Preview
              </h3>
              <div className="flex items-center gap-3">
                <button
                  onClick={fetchData}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center gap-2 text-sm"
                  title="Reload preview to see latest changes"
                >
                  <span>🔄</span>
                  Reload
                </button>
                <button
                  onClick={() => setShowPagePreview(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="border-2 border-[#ebded5] rounded-lg overflow-hidden">
              <div
                className="overflow-y-auto"
                style={{ maxHeight: "80vh", backgroundColor: "#f7f2ed" }}
              >
                {sections.length === 0 ? (
                  <div className="p-12 text-center">
                    <p className="text-gray-500 dark:text-gray-400">
                      No sections to preview. Add sections to see the full page
                      preview.
                    </p>
                  </div>
                ) : (
                  <div>
                    {sections
                      .filter((section) => section.isActive)
                      .sort((a, b) => a.order - b.order)
                      .map((section) => (
                        <SectionRenderer
                          key={section._id}
                          section={section as unknown as ISection}
                        />
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

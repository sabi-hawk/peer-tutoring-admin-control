"use client";

import { ISection } from "@/models/Section";
import Link from "next/link";
import { useState } from "react";

interface HeroSectionProps {
  section: ISection;
}

export default function HeroSection({ section }: HeroSectionProps) {
  const { content } = section;

  // Get background media and opacity from content
  const backgroundImage = content.backgroundImage as string | undefined;
  const backgroundVideo = content.backgroundVideo as string | undefined;
  const backgroundOpacity =
    (content.backgroundOpacity as number | undefined) ?? 0.3;

  // Contact form state
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: "" });

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          message: formData.message,
          businessPhone: "",
          companyName: "",
        }),
      });

      const data = await response.json();

      if (data.success) {
        setFormData({
          name: "",
          email: "",
          message: "",
        });
        setSubmitStatus({
          type: "success",
          message: "Message sent successfully! We'll get back to you soon.",
        });
      } else {
        setSubmitStatus({
          type: "error",
          message: data.error || "Failed to send message. Please try again.",
        });
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      setSubmitStatus({
        type: "error",
        message: "Failed to send message. Please try again later.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="relative min-h-[600px] sm:min-h-[700px] flex items-center overflow-hidden" style={{ backgroundColor: "#f7f2ed" }}>
      {/* Background Image/Video */}
      {(backgroundImage || backgroundVideo) && (
        <div className="absolute inset-0 z-0">
          {backgroundVideo ? (
            <video
              autoPlay
              loop
              muted
              playsInline
              className="w-full h-full object-cover"
              style={{ opacity: backgroundOpacity }}
            >
              <source src={backgroundVideo} type="video/mp4" />
              <source src={backgroundVideo} type="video/webm" />
            </video>
          ) : backgroundImage ? (
            <div
              className="w-full h-full bg-cover bg-center bg-no-repeat"
              style={{
                backgroundImage: `url(${backgroundImage})`,
                opacity: backgroundOpacity,
              }}
            />
          ) : null}
        </div>
      )}

      {/* Gradient Overlay */}
      {(backgroundImage || backgroundVideo) && (
        <div
          className="absolute inset-0 z-0"
          style={{ 
            background: "linear-gradient(135deg, rgba(247, 242, 237, 0.85) 0%, rgba(235, 222, 213, 0.75) 100%)"
          }}
        ></div>
      )}

      {/* Decorative Elements */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `
              linear-gradient(rgba(3, 204, 186, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(3, 204, 186, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: "40px 40px",
          }}
        ></div>

        {/* Floating decorative shapes */}
        <div className="absolute top-20 right-10 w-32 h-32 rounded-full opacity-5" style={{ backgroundColor: "#03ccba", filter: "blur(40px)" }}></div>
        <div className="absolute bottom-20 left-10 w-40 h-40 rounded-full opacity-5" style={{ backgroundColor: "#03ccba", filter: "blur(50px)" }}></div>
        <div className="absolute top-1/2 right-1/4 w-24 h-24 rounded-full opacity-5" style={{ backgroundColor: "#03ccba", filter: "blur(30px)" }}></div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column - Text Content (7 columns) */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-center lg:text-left">
            {/* Badge - Centered */}
            {content.subtitle && (
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full shadow-sm" style={{ backgroundColor: "#ebded5" }}>
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: "#03ccba" }}></div>
                <span className="text-xs sm:text-sm font-semibold tracking-wide uppercase" style={{ color: "rgb(35, 35, 35)" }}>
                  {content.subtitle}
                </span>
              </div>
            )}

            {/* Main Heading */}
            {content.title && (
              <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold leading-tight" style={{ color: "rgb(35, 35, 35)" }}>
                {String(content.title).split("\n").map((line: string, i: number, arr: string[]) => (
                  <span key={i} className="block">
                    {line}
                  </span>
                ))}
              </h1>
            )}

            {/* Description */}
            {content.description && (
              <p className="text-sm sm:text-base md:text-lg leading-relaxed max-w-2xl mx-auto lg:mx-0" style={{ color: "rgb(35, 35, 35)", opacity: 0.85 }}>
                {content.description}
              </p>
            )}

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-2 justify-center lg:justify-start">
              {content.buttonText && content.buttonLink && (
                <Link
                  href={content.buttonLink}
                  className="group inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl font-semibold text-base sm:text-lg transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-1"
                  style={{ backgroundColor: "#03ccba", color: "#ffffff" }}
                >
                  <span>{content.buttonText}</span>
                  <svg className="w-5 h-5 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
              )}
              {content.secondaryButtonText && content.secondaryButtonLink && (
                <Link
                  href={String(content.secondaryButtonLink)}
                  className="inline-flex items-center justify-center px-8 py-4 rounded-xl font-semibold text-base sm:text-lg transition-all duration-300 border-2 hover:shadow-lg"
                  style={{ 
                    borderColor: "#03ccba", 
                    color: "#03ccba",
                    backgroundColor: "transparent"
                  }}
                >
                  {content.secondaryButtonText}
                </Link>
              )}
            </div>
          </div>

          {/* Right Column - Contact Form (5 columns) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl shadow-2xl p-6 sm:p-7" style={{ backgroundColor: "#ffffff" }}>
              {/* Form Header */}
              <div className="mb-6">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ backgroundColor: "#03ccba" }}>
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold mb-2" style={{ color: "rgb(35, 35, 35)" }}>
                  Get Started Today
                </h2>
                <p className="text-sm" style={{ color: "rgb(35, 35, 35)", opacity: 0.7 }}>
                  Tell us about your learning goals and we'll help you achieve them.
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Full Name */}
                <div>
                  <label htmlFor="hero-name" className="block text-sm font-semibold mb-2" style={{ color: "rgb(35, 35, 35)" }}>
                    Full Name <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    id="hero-name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="John Doe"
                    required
                    className="w-full px-4 py-3 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2"
                    style={{
                      backgroundColor: "#f7f2ed",
                      borderColor: "rgba(35, 35, 35, 0.15)",
                      color: "rgb(35, 35, 35)",
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "#03ccba";
                      e.target.style.boxShadow = "0 0 0 3px rgba(3, 204, 186, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "rgba(35, 35, 35, 0.15)";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="hero-email" className="block text-sm font-semibold mb-2" style={{ color: "rgb(35, 35, 35)" }}>
                    Email <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <input
                    type="email"
                    id="hero-email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="john@example.com"
                    required
                    className="w-full px-4 py-3 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2"
                    style={{
                      backgroundColor: "#f7f2ed",
                      borderColor: "rgba(35, 35, 35, 0.15)",
                      color: "rgb(35, 35, 35)",
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "#03ccba";
                      e.target.style.boxShadow = "0 0 0 3px rgba(3, 204, 186, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "rgba(35, 35, 35, 0.15)";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>

                {/* Message */}
                <div>
                  <label htmlFor="hero-message" className="block text-sm font-semibold mb-2" style={{ color: "rgb(35, 35, 35)" }}>
                    Message <span style={{ color: "#ef4444" }}>*</span>
                  </label>
                  <textarea
                    id="hero-message"
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="I'm interested in learning..."
                    required
                    rows={3}
                    className="w-full px-4 py-3 rounded-lg border text-sm transition-all resize-none focus:outline-none focus:ring-2"
                    style={{
                      backgroundColor: "#f7f2ed",
                      borderColor: "rgba(35, 35, 35, 0.15)",
                      color: "rgb(35, 35, 35)",
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = "#03ccba";
                      e.target.style.boxShadow = "0 0 0 3px rgba(3, 204, 186, 0.1)";
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = "rgba(35, 35, 35, 0.15)";
                      e.target.style.boxShadow = "none";
                    }}
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full px-6 py-3.5 rounded-lg font-semibold text-base transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ backgroundColor: "#03ccba", color: "#ffffff" }}
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Sending...
                    </>
                  ) : (
                    <>
                      Send Message
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </>
                  )}
                </button>

                {/* Status Message */}
                {submitStatus.type && (
                  <div
                    className={`p-4 rounded-lg text-sm ${
                      submitStatus.type === "success"
                        ? "bg-green-50 border border-green-200 text-green-800"
                        : "bg-red-50 border border-red-200 text-red-800"
                    }`}
                  >
                    <p>{submitStatus.message}</p>
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

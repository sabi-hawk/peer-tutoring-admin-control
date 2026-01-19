"use client";

import { ISection } from "@/models/Section";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { getBackgroundStyle, getDefaultBackground } from "@/lib/section-helpers";

interface BlogSectionProps {
  section: ISection;
}

// Helper to check if image is a URL
const isImageUrl = (image?: string): boolean => {
  if (!image) return false;
  return image.startsWith("http") || image.startsWith("/");
};

export default function BlogSection({ section }: BlogSectionProps) {
  const { content } = section;
  const backgroundColor = (content.backgroundColor as string) || getDefaultBackground("blog");
  const background = getBackgroundStyle(backgroundColor, content.backgroundColorOpacity as number);
  const posts = Array.isArray(content.posts) ? content.posts : [];
  const [currentIndex, setCurrentIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);
  const autoSlideIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isUserInteractingRef = useRef(false);

  const itemsToShow = 3;
  const totalItems = posts.length;
  const mobileItemsToShow = 1;
  const totalSlides = Math.ceil(totalItems / mobileItemsToShow);

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % totalItems);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + totalItems) % totalItems);
  };

  // Touch handlers for mobile swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    isUserInteractingRef.current = true;
    if (autoSlideIntervalRef.current) {
      clearInterval(autoSlideIntervalRef.current);
      autoSlideIntervalRef.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const distance = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 50;

    if (distance > minSwipeDistance) {
      nextSlide();
    } else if (distance < -minSwipeDistance) {
      prevSlide();
    }

    touchStartX.current = null;
    touchEndX.current = null;
    resumeAutoSlide();
  };

  // Get visible items (3 at a time on desktop, 1 on mobile)
  const getVisibleItems = (isMobile: boolean = false) => {
    const visible = [];
    const items = isMobile ? mobileItemsToShow : itemsToShow;
    for (let i = 0; i < items; i++) {
      const index = (currentIndex + i) % totalItems;
      visible.push({ item: posts[index], originalIndex: index });
    }
    return visible;
  };

  // Calculate current slide index for dots (mobile)
  const getCurrentSlideIndex = () => {
    return Math.floor(currentIndex / mobileItemsToShow);
  };

  // Resume auto-slide helper
  const resumeAutoSlide = () => {
    setTimeout(() => {
      isUserInteractingRef.current = false;
      if (typeof window !== 'undefined' && window.innerWidth < 768 && totalItems > mobileItemsToShow) {
        if (autoSlideIntervalRef.current) {
          clearInterval(autoSlideIntervalRef.current);
        }
        autoSlideIntervalRef.current = setInterval(() => {
          if (!isUserInteractingRef.current) {
            setCurrentIndex((prev) => (prev + 1) % totalItems);
          }
        }, 5000);
      }
    }, 3000);
  };

  // Set up auto-slide on mount and when currentIndex changes (mobile only)
  useEffect(() => {
    const startAutoSlide = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 768 && totalItems > mobileItemsToShow) {
        if (autoSlideIntervalRef.current) {
          clearInterval(autoSlideIntervalRef.current);
        }
        autoSlideIntervalRef.current = setInterval(() => {
          if (!isUserInteractingRef.current) {
            setCurrentIndex((prev) => (prev + 1) % totalItems);
          }
        }, 5000);
      }
    };

    startAutoSlide();
    
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        if (autoSlideIntervalRef.current) {
          clearInterval(autoSlideIntervalRef.current);
          autoSlideIntervalRef.current = null;
        }
      } else {
        startAutoSlide();
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      if (autoSlideIntervalRef.current) {
        clearInterval(autoSlideIntervalRef.current);
      }
      window.removeEventListener('resize', handleResize);
    };
  }, [currentIndex, totalItems, mobileItemsToShow]);

  return (
    <section className={`py-12 sm:py-16 md:py-24 px-4 sm:px-6 lg:px-8 ${background.className || ""}`} style={background.style}>
      <div className="max-w-7xl mx-auto">
        {content.title && (
          <div className="text-center mb-10 sm:mb-12 md:mb-16">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4" style={{ color: "rgb(35, 35, 35)" }}>
              {content.title}
            </h2>
            {content.description && (
              <p className="text-base sm:text-lg max-w-3xl mx-auto" style={{ color: "rgb(35, 35, 35)", opacity: 0.8 }}>
                {content.description}
              </p>
            )}
          </div>
        )}

        {totalItems > 0 && (
          <div className="relative">
            {/* Left Arrow - Hidden on mobile */}
            {totalItems > itemsToShow && (
              <button
                onClick={prevSlide}
                className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 -translate-x-4 z-10 w-12 h-12 rounded-full items-center justify-center shadow-lg hover:scale-110 transition-all backdrop-blur-sm border"
                style={{ backgroundColor: "#ffffff", borderColor: "rgba(35, 35, 35, 0.1)", color: "rgb(35, 35, 35)" }}
                aria-label="Previous"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
            )}

            {/* Carousel Container */}
            <div
              className="relative overflow-hidden"
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              style={{ touchAction: 'pan-y' }}
            >
              {/* Mobile: Show 1 item at a time */}
              <div className="md:hidden overflow-hidden">
                <div 
                  className="flex transition-transform duration-500 ease-in-out"
                  style={{ transform: `translateX(-${currentIndex * 100}%)` }}
                >
                  {posts.map((post, index) => (
                    <article
                      key={index}
                      className="group flex-shrink-0 w-full px-2"
                    >
                      <Link href={post.link || "#"} className="block h-full">
                        <div className="rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300" style={{ backgroundColor: "#ffffff" }}>
                          {/* Post Image */}
                          <div className="relative h-56 overflow-hidden">
                            {isImageUrl(post.image) ? (
                              <img
                                src={post.image}
                                alt={post.title || "Blog post"}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: "#ebded5" }}>
                                <div className="text-6xl opacity-50">
                                  {post.image || "📝"}
                                </div>
                              </div>
                            )}
                            {/* Gradient Overlay */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                            {/* Category Badge */}
                            {post.category && (
                              <div className="absolute top-4 left-4">
                                <span className="px-3 py-1.5 rounded-full text-xs font-semibold shadow-md" style={{ backgroundColor: "#03ccba", color: "#ffffff" }}>
                                  {post.category}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Post Content */}
                          <div className="p-6">
                            {post.title && (
                              <h3 className="text-xl font-bold mb-3 line-clamp-2 group-hover:opacity-80 transition-opacity" style={{ color: "rgb(35, 35, 35)" }}>
                                {post.title}
                              </h3>
                            )}
                            {post.excerpt && (
                              <p className="text-sm mb-4 line-clamp-3 leading-relaxed" style={{ color: "rgb(35, 35, 35)", opacity: 0.7 }}>
                                {post.excerpt}
                              </p>
                            )}
                            <div className="flex items-center justify-between pt-4 border-t" style={{ borderColor: "rgba(35, 35, 35, 0.1)" }}>
                              <div className="flex items-center gap-4 text-xs" style={{ color: "rgb(35, 35, 35)", opacity: 0.6 }}>
                                {post.author && (
                                  <span className="flex items-center gap-1.5">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                    {post.author}
                                  </span>
                                )}
                                {post.date && (
                                  <span className="flex items-center gap-1.5">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                    {post.date}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-semibold flex items-center gap-1" style={{ color: "#03ccba" }}>
                                Read More
                                <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </article>
                  ))}
                </div>
              </div>

              {/* Desktop: Show 3 items */}
              <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {getVisibleItems(false).map(({ item: post, originalIndex }) => (
                  <article key={originalIndex} className="group">
                    <Link href={post.link || "#"} className="block h-full">
                      <div className="rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 h-full flex flex-col" style={{ backgroundColor: "#ffffff" }}>
                        {/* Post Image */}
                        <div className="relative h-56 overflow-hidden">
                          {isImageUrl(post.image) ? (
                            <img
                              src={post.image}
                              alt={post.title || "Blog post"}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: "#ebded5" }}>
                              <div className="text-6xl opacity-50">
                                {post.image || "📝"}
                              </div>
                            </div>
                          )}
                          {/* Gradient Overlay */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                          {/* Category Badge */}
                          {post.category && (
                            <div className="absolute top-4 left-4">
                              <span className="px-3 py-1.5 rounded-full text-xs font-semibold shadow-lg" style={{ backgroundColor: "#03ccba", color: "#ffffff" }}>
                                {post.category}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Post Content */}
                        <div className="p-6 flex-1 flex flex-col">
                          {post.title && (
                            <h3 className="text-xl font-bold mb-3 line-clamp-2 group-hover:opacity-80 transition-opacity" style={{ color: "rgb(35, 35, 35)" }}>
                              {post.title}
                            </h3>
                          )}
                          {post.excerpt && (
                            <p className="text-sm mb-4 line-clamp-3 leading-relaxed flex-1" style={{ color: "rgb(35, 35, 35)", opacity: 0.7 }}>
                              {post.excerpt}
                            </p>
                          )}
                          <div className="flex items-center justify-between pt-4 border-t mt-auto" style={{ borderColor: "rgba(35, 35, 35, 0.1)" }}>
                            <div className="flex items-center gap-4 text-xs" style={{ color: "rgb(35, 35, 35)", opacity: 0.6 }}>
                              {post.author && (
                                <span className="flex items-center gap-1.5">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                  </svg>
                                  {post.author}
                                </span>
                              )}
                              {post.date && (
                                <span className="flex items-center gap-1.5">
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                  </svg>
                                  {post.date}
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-semibold flex items-center gap-1" style={{ color: "#03ccba" }}>
                              Read More
                              <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            </div>

            {/* Right Arrow - Hidden on mobile */}
            {totalItems > itemsToShow && (
              <button
                onClick={nextSlide}
                className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 translate-x-4 z-10 w-12 h-12 rounded-full items-center justify-center shadow-lg hover:scale-110 transition-all backdrop-blur-sm border"
                style={{ backgroundColor: "#ffffff", borderColor: "rgba(35, 35, 35, 0.1)", color: "rgb(35, 35, 35)" }}
                aria-label="Next"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}

            {/* Dot Indicators - Only visible on mobile */}
            {totalItems > mobileItemsToShow && (
              <div className="flex justify-center gap-2 mt-8 md:hidden">
                {Array.from({ length: totalSlides }).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentIndex(index * mobileItemsToShow)}
                    className={`h-2 rounded-full transition-all ${
                      getCurrentSlideIndex() === index
                        ? 'w-8'
                        : 'w-2'
                    }`}
                    style={{
                      backgroundColor: getCurrentSlideIndex() === index ? "#03ccba" : "rgba(35, 35, 35, 0.2)"
                    }}
                    aria-label={`Go to slide ${index + 1}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {posts.length === 0 && (
          <div className="text-center py-12">
            <p style={{ color: "rgb(35, 35, 35)", opacity: 0.6 }}>No blog posts to display yet.</p>
          </div>
        )}
      </div>
    </section>
  );
}

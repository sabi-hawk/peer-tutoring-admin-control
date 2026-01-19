"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Loader from "@/components/admin/Loader";

interface Page {
  _id: string;
  title: string;
  slug: string;
  content: string;
  isPublished: boolean;
  order: number;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  ogImage?: string;
  ogTitle?: string;
  ogDescription?: string;
}

interface Item {
  _id: string;
  title: string;
  slug: string;
  isPublished: boolean;
  navOrder?: number;
}

interface Category {
  _id: string;
  title: string;
  slug: string;
  isPublished: boolean;
  navOrder?: number;
}

type NavItem =
  | {
      type: "page";
      id: string;
      title: string;
      order: number;
      isPublished: boolean;
    }
  | { type: "items"; title: string; navOrder: number; hasItems: boolean }
  | { type: "categories"; title: string; navOrder: number; hasItems: boolean };

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState<
    "pages" | "items" | "categories" | "settings"
  >("pages");
  const [settings, setSettings] = useState({
    itemsLabel: "Items",
    categoriesLabel: "Categories",
  });
  const [showSettingsForm, setShowSettingsForm] = useState(false);
  const [pages, setPages] = useState<Page[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [navItems, setNavItems] = useState<NavItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPageForm, setShowPageForm] = useState(false);
  const [editingPage, setEditingPage] = useState<Page | null>(null);
  const [pageForm, setPageForm] = useState({
    title: "",
    slug: "",
    isPublished: true,
    seoTitle: "",
    seoDescription: "",
    seoKeywords: "",
    ogImage: "",
    ogTitle: "",
    ogDescription: "",
  });

  useEffect(() => {
    checkAuth();
    fetchData();
    
    // Check for tab parameter in URL
    const urlParams = new URLSearchParams(window.location.search);
    const tabParam = urlParams.get("tab");
    if (tabParam && ["pages", "items", "categories", "settings"].includes(tabParam)) {
      setActiveTab(tabParam as "pages" | "items" | "categories" | "settings");
    } else {
      // Default to pages tab if no tab parameter
      setActiveTab("pages");
    }
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/check");
      const data = await res.json();
      if (!data.authenticated) {
        window.location.href = "/admin/login";
      }
    } catch {
      window.location.href = "/admin/login";
    }
  };

  const fetchData = async () => {
    try {
      const [pagesRes, itemsRes, categoriesRes, settingsRes] = await Promise.all([
        fetch("/api/pages?includeUnpublished=true"),
        fetch("/api/items?includeUnpublished=true"),
        fetch("/api/categories?includeUnpublished=true"),
        fetch("/api/settings"),
      ]);

      const pagesData = await pagesRes.json();
      const itemsData = await itemsRes.json();
      const categoriesData = await categoriesRes.json();

      const fetchedPages = pagesData.data || [];
      const fetchedItems = itemsData.data || [];
      const fetchedCategories = categoriesData.data || [];
      
      let fetchedSettings = null;
      try {
        const settingsData = await settingsRes.json();
        fetchedSettings = settingsData.data;
      } catch {
        // Settings might not exist yet, use defaults
      }

      setPages(fetchedPages);
      setItems(fetchedItems);
      setCategories(fetchedCategories);
      if (fetchedSettings) {
        setSettings(fetchedSettings);
      }

      const publishedPages = fetchedPages.filter((p: Page) => p.isPublished);
      const publishedItems = fetchedItems.filter(
        (s: Item) => s.isPublished
      );
      const publishedCategories = fetchedCategories.filter(
        (i: Category) => i.isPublished
      );

      const navItems: NavItem[] = [
        ...publishedPages.map((p: Page) => ({
          type: "page" as const,
          id: p._id,
          title: p.title,
          order: p.order,
          isPublished: p.isPublished,
        })),
        ...(publishedItems.length > 0
          ? [
              {
                type: "items" as const,
                title: "Items",
                navOrder:
                  publishedItems[0]?.navOrder ??
                  publishedPages.length +
                    (publishedCategories.length > 0 ? 0 : 1),
                hasItems: true,
              },
            ]
          : []),
        ...(publishedCategories.length > 0
          ? [
              {
                type: "categories" as const,
                title: "Categories",
                navOrder:
                  publishedCategories[0]?.navOrder ??
                  publishedPages.length +
                    (publishedItems.length > 0 ? 1 : 0) +
                    1,
                hasItems: true,
              },
            ]
          : []),
      ];

      navItems.sort((a, b) => {
        const aOrder = a.type === "page" ? a.order : a.navOrder;
        const bOrder = b.type === "page" ? b.order : b.navOrder;
        return aOrder - bOrder;
      });

      setNavItems(navItems);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingPage
        ? `/api/pages/id/${editingPage._id}`
        : "/api/pages";
      const method = editingPage ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...pageForm,
          order: editingPage ? editingPage.order : pages.length,
        }),
      });

      const data = await res.json();
      if (data.success) {
        await fetchData();
        setShowPageForm(false);
        setEditingPage(null);
        setPageForm({
          title: "",
          slug: "",
          isPublished: true,
          seoTitle: "",
          seoDescription: "",
          seoKeywords: "",
          ogImage: "",
          ogTitle: "",
          ogDescription: "",
        });
        if (data.templateApplied) {
          alert(
            data.message ||
              "Page created successfully! About Us template has been automatically applied with pre-configured sections."
          );
        }
      } else {
        alert(data.error || "Error saving page");
      }
    } catch (error) {
      console.error("Error saving page:", error);
      alert("Error saving page");
    }
  };

  const handleDeletePage = async (id: string) => {
    if (!confirm("Are you sure you want to delete this page?")) return;

    try {
      const res = await fetch(`/api/pages/id/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        await fetchData();
      } else {
        alert(data.error || "Error deleting page");
      }
    } catch (error) {
      console.error("Error deleting page:", error);
      alert("Error deleting page");
    }
  };

  const handleNavReorder = async (newNavItems: NavItem[]) => {
    try {
      const items = newNavItems.map((item, index) => {
        if (item.type === "page") {
          return { type: "page" as const, id: item.id, navOrder: index };
        } else if (item.type === "items") {
          return { type: "items" as const, navOrder: index };
        } else {
          return { type: "categories" as const, navOrder: index };
        }
      });

      const res = await fetch("/api/navigation/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });

      const data = await res.json();
      if (data.success) {
        setNavItems(newNavItems);
        await fetchData();
      } else {
        alert(data.error || "Error reordering navigation");
      }
    } catch (error) {
      console.error("Error reordering navigation:", error);
      alert("Error reordering navigation");
    }
  };

  const moveNavItem = (index: number, direction: "up" | "down") => {
    const newNavItems = [...navItems];
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= newNavItems.length) return;

    [newNavItems[index], newNavItems[newIndex]] = [
      newNavItems[newIndex],
      newNavItems[index],
    ];
    setNavItems(newNavItems);
    handleNavReorder(newNavItems);
  };

  const editPage = (page: Page) => {
    setEditingPage(page);
    setPageForm({
      title: page.title,
      slug: page.slug,
      isPublished: page.isPublished,
      seoTitle: page.seoTitle || "",
      seoDescription: page.seoDescription || "",
      seoKeywords: page.seoKeywords || "",
      ogImage: page.ogImage || "",
      ogTitle: page.ogTitle || "",
      ogDescription: page.ogDescription || "",
    });
    setShowPageForm(true);
  };

  const handleSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      const data = await res.json();
      if (data.success) {
        setSettings(data.data);
        alert("Settings saved successfully!");
      } else {
        alert(data.error || "Error saving settings");
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      alert("Error saving settings");
    }
  };

  if (loading) {
    return <Loader />;
  }

  const publishedPages = pages.filter((p) => p.isPublished);
  const publishedItems = items.filter((i) => i.isPublished);
  const publishedCategories = categories.filter((c) => c.isPublished);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Pages</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{pages.length}</p>
              <p className="text-xs text-gray-500 mt-1">
                {publishedPages.length} published
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Items</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{items.length}</p>
              <p className="text-xs text-gray-500 mt-1">
                {publishedItems.length} published
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Categories</p>
              <p className="text-3xl font-bold text-gray-900 mt-2">{categories.length}</p>
              <p className="text-xs text-gray-500 mt-1">
                {publishedCategories.length} published
              </p>
            </div>
            <div className="w-12 h-12 rounded-lg bg-purple-100 flex items-center justify-center">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            <button
              onClick={() => setActiveTab("pages")}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === "pages"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Pages & Navigation
            </button>
            <button
              onClick={() => setActiveTab("items")}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === "items"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Items
            </button>
            <button
              onClick={() => setActiveTab("categories")}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === "categories"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Categories
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                activeTab === "settings"
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
              }`}
            >
              Settings
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === "pages" && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Pages</h2>
                  <p className="text-sm text-gray-600 mt-1">
                    Manage your website pages and their content
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingPage(null);
                    setPageForm({
                      title: "",
                      slug: "",
                      isPublished: true,
                      seoTitle: "",
                      seoDescription: "",
                      seoKeywords: "",
                      ogImage: "",
                      ogTitle: "",
                      ogDescription: "",
                    });
                    setShowPageForm(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg hover:from-blue-700 hover:to-blue-600 shadow-md hover:shadow-lg transition-all font-medium"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add Page
                </button>
              </div>

              {showPageForm && (
                <div className="bg-gray-50 rounded-xl border border-gray-200 p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">
                    {editingPage ? "Edit" : "Add"} Page
                  </h3>
                  <form onSubmit={handlePageSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Title *
                        </label>
                        <input
                          type="text"
                          value={pageForm.title}
                          onChange={(e) =>
                            setPageForm({ ...pageForm, title: e.target.value })
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Navigation label
                        </p>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Slug *
                        </label>
                        <input
                          type="text"
                          value={pageForm.slug}
                          onChange={(e) =>
                            setPageForm({
                              ...pageForm,
                              slug: e.target.value
                                .toLowerCase()
                                .replace(/\s+/g, "-"),
                            })
                          }
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          required
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          URL-friendly identifier
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="isPublished"
                        checked={pageForm.isPublished}
                        onChange={(e) =>
                          setPageForm({
                            ...pageForm,
                            isPublished: e.target.checked,
                          })
                        }
                        className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <label htmlFor="isPublished" className="ml-2 text-sm text-gray-700">
                        Published (appears in navigation)
                      </label>
                    </div>

                    <div className="border-t pt-4 mt-4">
                      <h4 className="text-md font-semibold text-gray-900 mb-4">
                        SEO Settings
                      </h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Meta Title
                          </label>
                          <input
                            type="text"
                            value={pageForm.seoTitle}
                            onChange={(e) =>
                              setPageForm({
                                ...pageForm,
                                seoTitle: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="SEO title for search engines"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Meta Description
                          </label>
                          <textarea
                            value={pageForm.seoDescription}
                            onChange={(e) =>
                              setPageForm({
                                ...pageForm,
                                seoDescription: e.target.value,
                              })
                            }
                            rows={3}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="SEO description for search engines"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Meta Keywords
                          </label>
                          <input
                            type="text"
                            value={pageForm.seoKeywords}
                            onChange={(e) =>
                              setPageForm({
                                ...pageForm,
                                seoKeywords: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="Comma-separated keywords"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="border-t pt-4 mt-4">
                      <h4 className="text-md font-semibold text-gray-900 mb-4">
                        Open Graph Settings
                      </h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            OG Image URL
                          </label>
                          <input
                            type="text"
                            value={pageForm.ogImage}
                            onChange={(e) =>
                              setPageForm({
                                ...pageForm,
                                ogImage: e.target.value,
                              })
                            }
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            placeholder="https://example.com/image.jpg"
                          />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              OG Title
                            </label>
                            <input
                              type="text"
                              value={pageForm.ogTitle}
                              onChange={(e) =>
                                setPageForm({
                                  ...pageForm,
                                  ogTitle: e.target.value,
                                })
                              }
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              placeholder="Title for social media"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              OG Description
                            </label>
                            <input
                              type="text"
                              value={pageForm.ogDescription}
                              onChange={(e) =>
                                setPageForm({
                                  ...pageForm,
                                  ogDescription: e.target.value,
                                })
                              }
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              placeholder="Description for social media"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex space-x-3 pt-4">
                      <button
                        type="submit"
                        className="px-6 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg hover:from-blue-700 hover:to-blue-600 shadow-md font-medium transition-all"
                      >
                        Save Page
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowPageForm(false);
                          setEditingPage(null);
                          setPageForm({
                            title: "",
                            slug: "",
                            isPublished: true,
                            seoTitle: "",
                            seoDescription: "",
                            seoKeywords: "",
                            ogImage: "",
                            ogTitle: "",
                            ogDescription: "",
                          });
                        }}
                        className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}

              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Title
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Slug
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {pages.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center">
                            <div className="text-gray-500">
                              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                              <p className="mt-2 text-sm">No pages yet</p>
                              <p className="text-xs">Add a page to get started</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        pages.map((page) => (
                          <tr key={page._id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">
                                {page.title}
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-500">/{page.slug}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                  page.isPublished
                                    ? "bg-green-100 text-green-800"
                                    : "bg-gray-100 text-gray-800"
                                }`}
                              >
                                {page.isPublished ? "Published" : "Draft"}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <div className="flex items-center justify-end gap-3">
                                <Link
                                  href={`/admin/pages/${page._id}`}
                                  className="text-green-600 hover:text-green-900"
                                >
                                  Sections
                                </Link>
                                <button
                                  onClick={() => editPage(page)}
                                  className="text-blue-600 hover:text-blue-900"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeletePage(page._id)}
                                  className="text-red-600 hover:text-red-900"
                                >
                                  Delete
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Navigation Ordering */}
              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Navigation Order</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Reorder items in the navigation bar
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                          Order
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                          Type
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase">
                          Title
                        </th>
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {navItems.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                            No navigation items yet
                          </td>
                        </tr>
                      ) : (
                        navItems.map((item, index) => (
                          <tr key={`${item.type}-${item.type === "page" ? item.id : item.title}`} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => moveNavItem(index, "up")}
                                  disabled={index === 0}
                                  className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
                                  </svg>
                                </button>
                                <span className="text-sm font-medium text-gray-900">{index + 1}</span>
                                <button
                                  onClick={() => moveNavItem(index, "down")}
                                  disabled={index === navItems.length - 1}
                                  className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                                {item.type === "page"
                                  ? "Page"
                                  : item.type === "items"
                                  ? "Items"
                                  : "Categories"}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {item.title}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              {item.type === "page" ? (
                                <Link
                                  href={`/admin/pages/${item.id}`}
                                  className="text-blue-600 hover:text-blue-900"
                                >
                                  Manage
                                </Link>
                              ) : item.type === "items" ? (
                                <Link
                                  href="/admin/items"
                                  className="text-blue-600 hover:text-blue-900"
                                >
                                  Manage Items
                                </Link>
                              ) : (
                                <Link
                                  href="/admin/categories"
                                  className="text-blue-600 hover:text-blue-900"
                                >
                                  Manage Categories
                                </Link>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === "items" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Items Management</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Manage your items. Published items appear in the Items dropdown menu.
                </p>
              </div>
              <div>
                <Link
                  href="/admin/items"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg hover:from-blue-700 hover:to-blue-600 shadow-md font-medium transition-all"
                >
                  Manage Items
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-sm text-gray-600">Total Items</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{items.length}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-sm text-gray-600">Published</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{publishedItems.length}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "categories" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Categories Management</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Manage your categories. Published categories appear in the Categories dropdown menu.
                </p>
              </div>
              <div>
                <Link
                  href="/admin/categories"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg hover:from-blue-700 hover:to-blue-600 shadow-md font-medium transition-all"
                >
                  Manage Categories
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-sm text-gray-600">Total Categories</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{categories.length}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <p className="text-sm text-gray-600">Published</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{publishedCategories.length}</p>
                </div>
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Navigation Settings</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Customize the labels for Items and Categories in the navigation menu
                </p>
              </div>

              <div className="bg-white rounded-xl border border-gray-200 p-6">
                <form onSubmit={handleSettingsSubmit} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Items Label
                    </label>
                    <input
                      type="text"
                      value={settings.itemsLabel}
                      onChange={(e) =>
                        setSettings({ ...settings, itemsLabel: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Services, Products, Items"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      This label will appear in the navigation menu for the Items dropdown
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Categories Label
                    </label>
                    <input
                      type="text"
                      value={settings.categoriesLabel}
                      onChange={(e) =>
                        setSettings({ ...settings, categoriesLabel: e.target.value })
                      }
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Industries, Categories, Types"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      This label will appear in the navigation menu for the Categories dropdown
                    </p>
                  </div>

                  <div className="flex space-x-3 pt-4">
                    <button
                      type="submit"
                      className="px-6 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-lg hover:from-blue-700 hover:to-blue-600 shadow-md font-medium transition-all"
                    >
                      Save Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        fetchData();
                      }}
                      className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-medium transition-colors"
                    >
                      Reset
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-blue-50 rounded-xl border border-blue-200 p-6">
                <h3 className="text-lg font-semibold text-blue-900 mb-2">
                  Preview
                </h3>
                <p className="text-sm text-blue-800 mb-4">
                  These labels will appear in the navigation menu on your frontend site:
                </p>
                <div className="flex gap-4">
                  <div className="px-4 py-2 bg-white rounded-lg border border-blue-200">
                    <span className="text-sm font-medium text-gray-700">
                      {settings.itemsLabel}
                    </span>
                  </div>
                  <div className="px-4 py-2 bg-white rounded-lg border border-blue-200">
                    <span className="text-sm font-medium text-gray-700">
                      {settings.categoriesLabel}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

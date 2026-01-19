"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import IndustryTemplateEditor from "@/components/admin/IndustryTemplateEditor";
import Loader from "@/components/admin/Loader";

interface Category {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  content?: string;
}

export default function CategoryTemplateAdmin() {
  const params = useParams();
  const categoryId = params.id as string;

  const [category, setCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const categoryRes = await fetch(`/api/categories/id/${categoryId}`);
      const categoryData = await categoryRes.json();

      if (categoryData.success) {
        setCategory(categoryData.data);
      }
    } catch (error) {
      console.error("Error fetching category:", error);
    } finally {
      setLoading(false);
    }
  }, [categoryId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSave = async (content: string) => {
    try {
      const res = await fetch(`/api/categories/id/${categoryId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
        }),
      });

      const data = await res.json();

      if (data.success) {
        // Update local state
        setCategory((prev) => (prev ? { ...prev, content } : null));
      } else {
        throw new Error(data.error || "Failed to save");
      }
    } catch (error) {
      console.error("Error saving category:", error);
      throw error;
    }
  };

  if (loading) {
    return <Loader />;
  }

  if (!category) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Category not found
            </p>
            <Link
              href="/admin/categories"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              ← Back to Categories
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              Edit Category: {category.title}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Category URL: /categories/{category.slug}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/admin/categories"
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              ← Back
            </Link>
            <Link
              href={`/categories/${category.slug}`}
              target="_blank"
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              View Category
            </Link>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <IndustryTemplateEditor
            initialContent={category.content || ""}
            industryTitle={category.title}
            onSave={handleSave}
          />
        </div>
      </div>
    </div>
  );
}


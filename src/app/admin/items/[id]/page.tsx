"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import ServiceTemplateEditor from "@/components/admin/ServiceTemplateEditor";
import Loader from "@/components/admin/Loader";

interface Item {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  content?: string;
}

export default function ItemTemplateAdmin() {
  const params = useParams();
  const itemId = params.id as string;

  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const itemRes = await fetch(`/api/items/id/${itemId}`);
      const itemData = await itemRes.json();

      if (itemData.success) {
        setItem(itemData.data);
      }
    } catch (error) {
      console.error("Error fetching item:", error);
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSave = async (content: string) => {
    try {
      const res = await fetch(`/api/items/id/${itemId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
        }),
      });

      const data = await res.json();

      if (data.success) {
        // Update local state
        setItem((prev) => (prev ? { ...prev, content } : null));
      } else {
        throw new Error(data.error || "Failed to save");
      }
    } catch (error) {
      console.error("Error saving item:", error);
      throw error;
    }
  };

  if (loading) {
    return <Loader />;
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              Item not found
            </p>
            <Link
              href="/admin/items"
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
            >
              ← Back to Items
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
              Edit Item: {item.title}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Item URL: /items/{item.slug}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/admin/items"
              className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded hover:bg-gray-300 dark:hover:bg-gray-600"
            >
              ← Back
            </Link>
            <Link
              href={`/items/${item.slug}`}
              target="_blank"
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              View Item
            </Link>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <ServiceTemplateEditor
            initialContent={item.content || ""}
            serviceTitle={item.title}
            onSave={handleSave}
          />
        </div>
      </div>
    </div>
  );
}


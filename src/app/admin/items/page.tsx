"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Loader from "@/components/admin/Loader";
import IconUpload from "@/components/admin/IconUpload";

interface Item {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  icon?: string;
  isPublished: boolean;
  order: number;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  ogImage?: string;
  ogTitle?: string;
  ogDescription?: string;
}

export default function ItemsAdmin() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [showItemForm, setShowItemForm] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [itemForm, setItemForm] = useState({
    title: "",
    slug: "",
    description: "",
    icon: "",
    isPublished: true,
    seoTitle: "",
    seoDescription: "",
    seoKeywords: "",
    ogImage: "",
    ogTitle: "",
    ogDescription: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const res = await fetch("/api/items");
      const data = await res.json();
      setItems(data.data || []);
    } catch (error) {
      console.error("Error fetching items:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingItem
        ? `/api/items/id/${editingItem._id}`
        : "/api/items";
      const method = editingItem ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...itemForm,
          order: editingItem ? editingItem.order : items.length,
        }),
      });

      const data = await res.json();
      if (data.success) {
        await fetchData();
        setShowItemForm(false);
        setEditingItem(null);
        setItemForm({
          title: "",
          slug: "",
          description: "",
          icon: "",
          isPublished: true,
          seoTitle: "",
          seoDescription: "",
          seoKeywords: "",
          ogImage: "",
          ogTitle: "",
          ogDescription: "",
        });
      } else {
        alert(data.error || "Error saving item");
      }
    } catch (error) {
      console.error("Error saving item:", error);
      alert("Error saving item");
    }
  };

  const handleDeleteItem = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this item? This will also delete the associated item page."
      )
    )
      return;

    try {
      const res = await fetch(`/api/items/id/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        await fetchData();
      } else {
        alert(data.error || "Error deleting item");
      }
    } catch (error) {
      console.error("Error deleting item:", error);
      alert("Error deleting item");
    }
  };

  const handleReorder = async (newItems: Item[]) => {
    try {
      const res = await fetch("/api/items/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: newItems.map((item, index) => ({
            id: item._id,
            order: index,
          })),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setItems(newItems);
      }
    } catch (error) {
      console.error("Error reordering:", error);
    }
  };

  const moveItem = (index: number, direction: "up" | "down") => {
    const newItems = [...items];
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= newItems.length) return;

    [newItems[index], newItems[newIndex]] = [
      newItems[newIndex],
      newItems[index],
    ];
    setItems(newItems);
    handleReorder(newItems);
  };

  const editItem = (item: Item) => {
    setEditingItem(item);
    setItemForm({
      title: item.title,
      slug: item.slug,
      description: item.description || "",
      icon: item.icon || "",
      isPublished: item.isPublished,
      seoTitle: item.seoTitle || "",
      seoDescription: item.seoDescription || "",
      seoKeywords: item.seoKeywords || "",
      ogImage: item.ogImage || "",
      ogTitle: item.ogTitle || "",
      ogDescription: item.ogDescription || "",
    });
    setShowItemForm(true);
  };

  if (loading) {
    return <Loader />;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/admin" className="text-blue-600 hover:text-blue-800">
            ← Back to Admin
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mt-4">
            Items Management
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Manage your items. Each item creates a pre-filled item page
            that you can customize.
          </p>
        </div>

        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white">
            Items ({items.length})
          </h2>
          <button
            onClick={() => {
              setEditingItem(null);
              setItemForm({
                title: "",
                slug: "",
                description: "",
                icon: "",
                isPublished: true,
                seoTitle: "",
                seoDescription: "",
                seoKeywords: "",
                ogImage: "",
                ogTitle: "",
                ogDescription: "",
              });
              setShowItemForm(true);
            }}
            className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
          >
            + Add Item
          </button>
        </div>

        {showItemForm && (
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow mb-6">
            <h3 className="text-lg font-semibold mb-4">
              {editingItem ? "Edit" : "Add"} Item
            </h3>
            <form onSubmit={handleItemSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={itemForm.title}
                  onChange={(e) =>
                    setItemForm({ ...itemForm, title: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Item name (e.g., &quot;Web Development&quot;)
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Slug</label>
                <input
                  type="text"
                  value={itemForm.slug}
                  onChange={(e) =>
                    setItemForm({
                      ...itemForm,
                      slug: e.target.value.toLowerCase().replace(/\s+/g, "-"),
                    })
                  }
                  className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  URL-friendly identifier (e.g., &quot;web-development&quot; for
                  /items/web-development)
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Description
                </label>
                <textarea
                  value={itemForm.description}
                  onChange={(e) =>
                    setItemForm({
                      ...itemForm,
                      description: e.target.value,
                    })
                  }
                  rows={3}
                  className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                  placeholder="Brief description of the item"
                />
              </div>
              <div>
                <IconUpload
                  label="Icon (for dropdown menu)"
                  value={itemForm.icon}
                  onChange={(value) =>
                    setItemForm({
                      ...itemForm,
                      icon: value,
                    })
                  }
                  placeholder="📱 or https://example.com/icon.svg or upload image"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Icon displayed in the navigation dropdown menu. Can be an
                  emoji, URL, or uploaded image.
                </p>
              </div>
              <div className="border-t pt-4 mt-4">
                <h4 className="text-md font-semibold mb-4 text-gray-900 dark:text-white">
                  SEO & Meta Information
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      SEO Title
                    </label>
                    <input
                      type="text"
                      value={itemForm.seoTitle}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          seoTitle: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      SEO Description
                    </label>
                    <textarea
                      value={itemForm.seoDescription}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          seoDescription: e.target.value,
                        })
                      }
                      rows={2}
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      SEO Keywords
                    </label>
                    <input
                      type="text"
                      value={itemForm.seoKeywords}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          seoKeywords: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                      placeholder="keyword1, keyword2, keyword3"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      OG Image URL
                    </label>
                    <input
                      type="text"
                      value={itemForm.ogImage}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          ogImage: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      OG Title
                    </label>
                    <input
                      type="text"
                      value={itemForm.ogTitle}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          ogTitle: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">
                      OG Description
                    </label>
                    <textarea
                      value={itemForm.ogDescription}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          ogDescription: e.target.value,
                        })
                      }
                      rows={2}
                      className="w-full px-3 py-2 border rounded-md dark:bg-gray-700 dark:border-gray-600"
                    />
                  </div>
                </div>
              </div>
              <div>
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={itemForm.isPublished}
                    onChange={(e) =>
                      setItemForm({
                        ...itemForm,
                        isPublished: e.target.checked,
                      })
                    }
                    className="mr-2"
                  />
                  <span className="text-sm">Published</span>
                </label>
              </div>
              <div className="flex space-x-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
                >
                  {editingItem ? "Update" : "Create"} Item
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowItemForm(false);
                    setEditingItem(null);
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md hover:bg-gray-50 dark:border-gray-600 dark:hover:bg-gray-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Order
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Title
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                  Slug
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
              {items.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-4 text-center text-gray-500"
                  >
                    No items yet. Click &quot;Add Item&quot; to get
                    started.
                  </td>
                </tr>
              ) : (
                items.map((item, index) => (
                  <tr key={item._id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => moveItem(index, "up")}
                          disabled={index === 0}
                          className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                          title="Move up"
                        >
                          ↑
                        </button>
                        <span className="text-sm text-gray-900 dark:text-white">
                          {item.order}
                        </span>
                        <button
                          onClick={() => moveItem(index, "down")}
                          disabled={index === items.length - 1}
                          className="text-gray-400 hover:text-gray-600 disabled:opacity-30"
                          title="Move down"
                        >
                          ↓
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                      {item.title}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      /items/{item.slug}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          item.isPublished
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {item.isPublished ? "Published" : "Draft"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <Link
                        href={`/admin/items/${item._id}`}
                        className="text-green-600 hover:text-green-900"
                      >
                        Edit Item
                      </Link>
                      <button
                        onClick={() => editItem(item)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDeleteItem(item._id)}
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
      </div>
    </div>
  );
}


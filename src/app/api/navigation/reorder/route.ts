import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import Item from "@/models/Item";
import Category from "@/models/Category";

// POST reorder navigation items (pages, items dropdown, categories dropdown)
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const { items } = body; // Array of { type: 'page' | 'items' | 'categories', id?: string, navOrder: number }

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { success: false, error: "Items must be an array" },
        { status: 400 }
      );
    }

    // Update all navigation items with new navOrder
    const updatePromises = items.map(
      async (item: {
        type: "page" | "items" | "categories";
        id?: string;
        navOrder: number;
      }) => {
        if (item.type === "page" && item.id) {
          return Page.findByIdAndUpdate(
            item.id,
            { order: item.navOrder },
            { new: true }
          );
        } else if (item.type === "items") {
          // Update all published items with the same navOrder
          return Item.updateMany(
            { isPublished: true },
            { navOrder: item.navOrder }
          );
        } else if (item.type === "categories") {
          // Update all published categories with the same navOrder
          return Category.updateMany(
            { isPublished: true },
            { navOrder: item.navOrder }
          );
        }
      }
    );

    await Promise.all(updatePromises);

    return NextResponse.json({ success: true });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

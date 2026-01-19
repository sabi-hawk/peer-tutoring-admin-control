import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Category from "@/models/Category";

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const { categories } = body;

    if (!Array.isArray(categories)) {
      return NextResponse.json(
        { success: false, error: "Categories array is required" },
        { status: 400 }
      );
    }

    // Update order for each category
    const updatePromises = categories.map((item: { id: string; order: number }) =>
      Category.findByIdAndUpdate(item.id, { order: item.order })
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


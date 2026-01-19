import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Item from "@/models/Item";

// POST reorder items
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const { items } = body;

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { success: false, error: "Items array is required" },
        { status: 400 }
      );
    }

    // Update order for each item
    const updatePromises = items.map(
      ({ id, order }: { id: string; order: number }) =>
        Item.findByIdAndUpdate(id, { order }, { new: true })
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


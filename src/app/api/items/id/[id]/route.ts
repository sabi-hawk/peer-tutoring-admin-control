import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Item from "@/models/Item";

// GET item by id
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    
    // Check if request is from admin (has auth)
    const isAdmin = request.headers.get("cookie")?.includes("admin-session") || false;
    
    // Build query - filter by published if not admin
    const query: any = { _id: id };
    if (!isAdmin) {
      query.isPublished = true;
    }
    
    const item = await Item.findOne(query).lean();

    if (!item) {
      return NextResponse.json(
        { success: false, error: "Item not found" },
        { status: 404 }
      );
    }

    // Serialize ObjectId to string
    const serializedItem = {
      ...item,
      _id: item._id.toString(),
    };

    const response = NextResponse.json({ success: true, data: serializedItem });
    
    // Add CORS headers for public access
    if (!isAdmin) {
      response.headers.set("Access-Control-Allow-Origin", process.env.FRONTEND_URL || "*");
      response.headers.set("Access-Control-Allow-Methods", "GET, OPTIONS");
      response.headers.set("Access-Control-Allow-Headers", "Content-Type");
    }
    
    return response;
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

// Handle CORS preflight
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": process.env.FRONTEND_URL || "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

// PUT update item by id
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;
    const body = await request.json();

    // Log the update for debugging
    console.log(
      "Updating item:",
      id,
      "with content length:",
      body.content?.length || 0
    );

    const item = await Item.findByIdAndUpdate(
      id,
      { $set: body },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!item) {
      return NextResponse.json(
        { success: false, error: "Item not found" },
        { status: 404 }
      );
    }

    // Verify content was saved - reload to ensure we get the latest
    const updatedItem = await Item.findById(id).lean();
    console.log(
      "Item updated. Content length:",
      updatedItem?.content?.length || 0,
      "Content preview:",
      updatedItem?.content?.substring(0, 100) || "none"
    );

    // Serialize ObjectId to string
    const serializedItem = {
      ...item.toObject(),
      _id: item._id.toString(),
    };

    return NextResponse.json({ success: true, data: serializedItem });
  } catch (error) {
    console.error("Error updating item:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

// DELETE item by id
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;

    const item = await Item.findByIdAndDelete(id);

    if (!item) {
      return NextResponse.json(
        { success: false, error: "Item not found" },
        { status: 404 }
      );
    }

    // Item deletion - no sections to clean up anymore

    // Serialize ObjectId to string
    const serializedItem = {
      ...item.toObject(),
      _id: item._id.toString(),
    };

    return NextResponse.json({ success: true, data: serializedItem });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}


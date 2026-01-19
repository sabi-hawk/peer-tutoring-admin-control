import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Category from "@/models/Category";

// GET category by id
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
    
    const category = await Category.findOne(query).lean();

    if (!category) {
      return NextResponse.json(
        { success: false, error: "Category not found" },
        { status: 404 }
      );
    }

    // Serialize ObjectId to string
    const serializedCategory = {
      ...category,
      _id: category._id.toString(),
    };

    const response = NextResponse.json({ success: true, data: serializedCategory });
    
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

// PUT update category by id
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
      "Updating category:",
      id,
      "with content length:",
      body.content?.length || 0
    );

    const category = await Category.findByIdAndUpdate(
      id,
      { $set: body },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!category) {
      return NextResponse.json(
        { success: false, error: "Category not found" },
        { status: 404 }
      );
    }

    // Verify content was saved - reload to ensure we get the latest
    const updatedCategory = await Category.findById(id).lean();
    console.log(
      "Category updated. Content length:",
      updatedCategory?.content?.length || 0,
      "Content preview:",
      updatedCategory?.content?.substring(0, 100) || "none"
    );

    // Serialize ObjectId to string
    const serializedCategory = {
      ...category.toObject(),
      _id: category._id.toString(),
    };

    return NextResponse.json({ success: true, data: serializedCategory });
  } catch (error) {
    console.error("Error updating category:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

// DELETE category by id
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const { id } = await params;

    const category = await Category.findByIdAndDelete(id);

    if (!category) {
      return NextResponse.json(
        { success: false, error: "Category not found" },
        { status: 404 }
      );
    }

    // Category deletion - no sections to clean up anymore

    // Serialize ObjectId to string
    const serializedCategory = {
      ...category.toObject(),
      _id: category._id.toString(),
    };

    return NextResponse.json({ success: true, data: serializedCategory });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}


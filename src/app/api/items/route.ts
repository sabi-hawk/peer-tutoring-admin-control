import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Item, { IItem } from "@/models/Item";
import { getDefaultServiceTemplateForTitle } from "@/lib/service-template";

// GET all items
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    // Check if request is from admin (has auth)
    const isAdmin = request.headers.get("cookie")?.includes("admin-token") || false;
    
    // Filter by published status if not admin
    const query = isAdmin ? {} : { isPublished: true };
    
    const items = await Item.find(query)
      .sort({ order: 1, createdAt: -1 })
      .lean();

    // Serialize ObjectIds to strings
    const serializedItems = items.map((item) => ({
      ...item,
      _id: item._id.toString(),
    }));

    const response = NextResponse.json({ success: true, data: serializedItems });
    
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

// POST create new item
export async function POST(request: NextRequest) {
  let item: IItem | null = null;
  try {
    await connectDB();
    const body = await request.json();
    const {
      title,
      slug,
      description,
      icon,
      isPublished,
      order,
      seoTitle,
      seoDescription,
      seoKeywords,
      ogImage,
      ogTitle,
      ogDescription,
    } = body;

    if (!title || !slug) {
      return NextResponse.json(
        { success: false, error: "Title and slug are required" },
        { status: 400 }
      );
    }

    // Get the highest order value to set new item order
    const maxOrderItem = await Item.findOne().sort({ order: -1 });
    const newOrder =
      order !== undefined ? order : (maxOrderItem?.order ?? -1) + 1;

    // Initialize default template content
    const defaultTemplate = getDefaultServiceTemplateForTitle(title);
    const templateContent = JSON.stringify(defaultTemplate);

    // Create the item
    try {
      item = await Item.create({
        title,
        slug,
        description: description || "",
        icon: icon || "",
        content: templateContent,
        isPublished: isPublished !== undefined ? isPublished : true,
        order: newOrder,
        seoTitle,
        seoDescription,
        seoKeywords,
        ogImage,
        ogTitle,
        ogDescription,
      });
    } catch (itemError) {
      // If item creation fails, throw it up to outer catch
      throw itemError;
    }

    if (!item || !item._id) {
      return NextResponse.json(
        { success: false, error: "Item creation failed" },
        { status: 500 }
      );
    }

    // Serialize the item document
    if (!item) {
      return NextResponse.json(
        { success: false, error: "Item creation failed" },
        { status: 500 }
      );
    }

    const serializedItem = {
      ...item.toObject(),
      _id: item._id.toString(),
    };

    return NextResponse.json(
      {
        success: true,
        data: serializedItem,
        message: `Item created successfully. Item page available at /items/${slug}`,
      },
      { status: 201 }
    );
  } catch (error) {
    // If item was created but page creation failed, clean up the item
    if (typeof item !== "undefined" && item && item._id) {
      try {
        await Item.findByIdAndDelete(item._id);
      } catch (cleanupError) {
        console.error("Error cleaning up item:", cleanupError);
      }
    }

    if (error instanceof Error && "code" in error && error.code === 11000) {
      return NextResponse.json(
        { success: false, error: "Slug already exists" },
        { status: 400 }
      );
    }

    // Handle Mongoose validation errors
    if (
      error &&
      typeof error === "object" &&
      "name" in error &&
      error.name === "ValidationError"
    ) {
      const mongooseError = error as {
        errors?: Record<string, { message: string }>;
      };
      const errorMessages = Object.values(mongooseError.errors || {}).map(
        (err) => err.message
      );
      return NextResponse.json(
        { success: false, error: errorMessages.join(", ") },
        { status: 400 }
      );
    }

    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Item creation error:", error);
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}


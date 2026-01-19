import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Category, { ICategory } from "@/models/Category";
import { getDefaultIndustryTemplateForTitle } from "@/lib/industry-template";

// GET all categories
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    
    // Check if request is from admin (has auth)
    const isAdmin = request.headers.get("cookie")?.includes("admin-token") || false;
    
    // Filter by published status if not admin
    const query = isAdmin ? {} : { isPublished: true };
    
    const categories = await Category.find(query)
      .sort({ order: 1, createdAt: -1 })
      .lean();

    // Serialize ObjectIds to strings
    const serializedCategories = categories.map((category) => ({
      ...category,
      _id: category._id.toString(),
    }));

    const response = NextResponse.json({ success: true, data: serializedCategories });
    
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

// POST create new category
export async function POST(request: NextRequest) {
  let category: ICategory | null = null;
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

    // Get the highest order value to set new category order
    const maxOrderCategory = await Category.findOne().sort({ order: -1 });
    const newOrder =
      order !== undefined ? order : (maxOrderCategory?.order ?? -1) + 1;

    // Initialize default template content
    const defaultTemplate = getDefaultIndustryTemplateForTitle(title);
    const templateContent = JSON.stringify(defaultTemplate);

    // Create the category
    try {
      category = await Category.create({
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
    } catch (categoryError) {
      // If category creation fails, throw it up to outer catch
      throw categoryError;
    }

    if (!category || !category._id) {
      return NextResponse.json(
        { success: false, error: "Category creation failed" },
        { status: 500 }
      );
    }

    // Serialize the category document
    const serializedCategory = {
      ...category.toObject(),
      _id: category._id.toString(),
    };

    return NextResponse.json(
      {
        success: true,
        data: serializedCategory,
        message: `Category created successfully. Category page available at /categories/${slug}`,
      },
      { status: 201 }
    );
  } catch (error) {
    // If category was created but something else failed, clean up the category
    if (category && category._id) {
      try {
        await Category.findByIdAndDelete(category._id);
      } catch (cleanupError) {
        console.error("Error cleaning up category:", cleanupError);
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
    console.error("Category creation error:", error);
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}


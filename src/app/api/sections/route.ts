import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Section, { ISectionContent, ISection } from "@/models/Section";
import Page from "@/models/Page";
import Item from "@/models/Item";
import Category from "@/models/Category";
import mongoose from "mongoose";

// GET all sections, optionally filtered by pageId, itemId, or categoryId
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const pageId = searchParams.get("pageId");
    const itemId = searchParams.get("itemId");
    const categoryId = searchParams.get("categoryId");

    // Check if request is from admin (has auth)
    const isAdmin = request.headers.get("cookie")?.includes("admin-session") || false;

    const query: { pageId?: string; itemId?: string; categoryId?: string; isActive?: boolean } = {};
    if (pageId) query.pageId = pageId;
    if (itemId) query.itemId = itemId;
    if (categoryId) query.categoryId = categoryId;
    
    // Filter by active sections if not admin
    if (!isAdmin) {
      query.isActive = true;
    }

    let sections = await Section.find(query).sort({ order: 1 }).lean();

    // If not admin, filter sections where parent (page/item/category) is published
    if (!isAdmin) {
      const filteredSections = [];
      for (const section of sections) {
        let isParentPublished = true;
        
        if (section.pageId) {
          const page = await Page.findById(section.pageId).lean();
          isParentPublished = page?.isPublished === true;
        } else if (section.itemId) {
          const item = await Item.findById(section.itemId).lean();
          isParentPublished = item?.isPublished === true;
        } else if (section.categoryId) {
          const category = await Category.findById(section.categoryId).lean();
          isParentPublished = category?.isPublished === true;
        }
        
        if (isParentPublished) {
          filteredSections.push(section);
        }
      }
      sections = filteredSections;
    }

    // Convert ObjectIds to strings
    const serializedSections = sections.map((section) => ({
      ...section,
      _id: section._id.toString(),
      pageId: section.pageId ? section.pageId.toString() : undefined,
      itemId: section.itemId ? section.itemId.toString() : undefined,
      categoryId: section.categoryId ? section.categoryId.toString() : undefined,
    }));

    const response = NextResponse.json({ success: true, data: serializedSections });
    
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

// POST create new section
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const { pageId, itemId, categoryId, type, content, order, isActive } = body;

    if (!type) {
      return NextResponse.json(
        { success: false, error: "Section type is required" },
        { status: 400 }
      );
    }

    if (!pageId && !itemId && !categoryId) {
      return NextResponse.json(
        { success: false, error: "Either Page ID, Item ID, or Category ID is required" },
        { status: 400 }
      );
    }

    const sectionData: {
      pageId?: string | mongoose.Types.ObjectId;
      itemId?: string | mongoose.Types.ObjectId;
      categoryId?: string | mongoose.Types.ObjectId;
      type: string;
      content: ISectionContent;
      order: number;
      isActive: boolean;
    } = {
      type,
      content: (content || {}) as ISectionContent,
      order: order ?? 0,
      isActive: isActive !== undefined ? isActive : true,
    };

    if (pageId) sectionData.pageId = pageId;
    if (itemId) sectionData.itemId = itemId;
    if (categoryId) sectionData.categoryId = categoryId;

    // Create section - Mongoose will handle ObjectId conversion from strings
    // Using type assertion to tell TypeScript this is a single document creation
    const section = (await Section.create([sectionData]))[0] as ISection & {
      _id: mongoose.Types.ObjectId;
    };

    // Convert to plain object and serialize ObjectIds
    const serializedSection = {
      ...section.toObject(),
      _id: section._id.toString(),
      pageId: section.pageId ? section.pageId.toString() : undefined,
      itemId: section.itemId ? section.itemId.toString() : undefined,
      categoryId: section.categoryId ? section.categoryId.toString() : undefined,
    };

    return NextResponse.json(
      { success: true, data: serializedSection },
      { status: 201 }
    );
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

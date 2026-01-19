import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Page from "@/models/Page";
import Section from "@/models/Section";
import {
  isAboutPage,
  isContactPage,
  getTemplate,
} from "@/lib/about-page-templates";
import { getCORSHeaders } from "@/lib/api-helpers";

// GET all pages
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const includeUnpublished = searchParams.get("includeUnpublished") === "true";
    const isAuth = request.headers.get("x-auth-admin") === process.env.ADMIN_SECRET;
    // Check if request is from admin (has auth cookie)
    const isAdmin = request.headers.get("cookie")?.includes("admin-token") || false;

    const query: { isPublished?: boolean } = {};
    // Return all pages if admin or if includeUnpublished is explicitly true
    if (!isAdmin && !includeUnpublished && !isAuth) {
      query.isPublished = true;
    }

    const pages = await Page.find(query)
      .sort({ order: 1, createdAt: -1 })
      .lean();

    const serializedPages = pages.map((page) => ({
      ...page,
      _id: page._id.toString(),
    }));

    const headers = getCORSHeaders(request.headers.get("origin"));
    return NextResponse.json({ success: true, data: serializedPages }, { headers });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

// OPTIONS handler for CORS preflight
export async function OPTIONS(request: NextRequest) {
  const headers = getCORSHeaders(request.headers.get("origin"));
  return new NextResponse(null, { status: 204, headers });
}

// POST create new page
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const {
      title,
      slug,
      content,
      isPublished,
      order,
      seoTitle,
      seoDescription,
      seoKeywords,
      ogImage,
      ogTitle,
      ogDescription,
      applyTemplate,
    } = body;

    if (!title || !slug) {
      return NextResponse.json(
        { success: false, error: "Title and slug are required" },
        { status: 400 }
      );
    }

    // Get the highest order value to set new page order
    const maxOrderPage = await Page.findOne().sort({ order: -1 });
    const newOrder =
      order !== undefined ? order : (maxOrderPage?.order ?? -1) + 1;

    const page = await Page.create({
      title,
      slug,
      content: content || "",
      isPublished: isPublished !== undefined ? isPublished : true,
      order: newOrder,
      seoTitle,
      seoDescription,
      seoKeywords,
      ogImage,
      ogTitle,
      ogDescription,
    });

    // Auto-apply template if it's an About or Contact page or if explicitly requested
    let templateApplied = false;
    let appliedTemplateName = "";
    if (
      applyTemplate ||
      isAboutPage(slug, title) ||
      isContactPage(slug, title)
    ) {
      const templateName = isContactPage(slug, title) ? "contact" : "about";
      const template = getTemplate(templateName);
      if (template) {
        // Create sections from template
        for (const sectionData of template.sections) {
          await Section.create({
            ...sectionData,
            pageId: page._id.toString(),
          });
        }
        templateApplied = true;
        appliedTemplateName = template.name;
      }
    }

    return NextResponse.json({
      success: true,
      data: page,
      templateApplied,
      message: templateApplied
        ? `Page created with ${appliedTemplateName} template applied`
        : "Page created successfully",
    });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      return NextResponse.json(
        { success: false, error: "Slug already exists" },
        { status: 400 }
      );
    }
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: errorMessage },
      { status: 500 }
    );
  }
}

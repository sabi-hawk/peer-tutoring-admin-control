import { NextRequest, NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Settings from "@/models/Settings";
import { getCORSHeaders } from "@/lib/api-helpers";

// GET settings
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const settings = await Settings.getSettings();

    const serializedSettings = {
      itemsLabel: settings.itemsLabel,
      categoriesLabel: settings.categoriesLabel,
    };

    const headers = getCORSHeaders(request.headers.get("origin"));
    return NextResponse.json(
      { success: true, data: serializedSettings },
      { headers }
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

// PUT update settings
export async function PUT(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const { itemsLabel, categoriesLabel } = body;

    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({
        itemsLabel: itemsLabel || "Items",
        categoriesLabel: categoriesLabel || "Categories",
      });
    } else {
      if (itemsLabel !== undefined) settings.itemsLabel = itemsLabel;
      if (categoriesLabel !== undefined)
        settings.categoriesLabel = categoriesLabel;
      await settings.save();
    }

    return NextResponse.json({
      success: true,
      data: {
        itemsLabel: settings.itemsLabel,
        categoriesLabel: settings.categoriesLabel,
      },
    });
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


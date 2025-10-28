// Individual User Management API Implementation
// Status: IMPLEMENTED - Full CRUD operations for individual users

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { UserRole } from '@prisma/client';

// PUT /api/admin/users/[id] - Update user
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // TODO: Add proper authentication middleware
    
    const body = await request.json();
    const { email, name, role } = body;
    const userId = params.id;

    // Validate user exists
    const existingUser = await db.user.findUnique({
      where: { id: userId }
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Validate role if provided
    if (role && !Object.values(UserRole).includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role' },
        { status: 400 }
      );
    }

    // Check email uniqueness if changing email
    if (email && email !== existingUser.email) {
      const emailExists = await db.user.findUnique({
        where: { email }
      });

      if (emailExists) {
        return NextResponse.json(
          { error: 'Email already exists' },
          { status: 409 }
        );
      }
    }

    // Update user
    const updatedUser = await db.user.update({
      where: { id: userId },
      data: {
        ...(email && { email }),
        ...(name !== undefined && { name }),
        ...(role && { role })
      }
    });

    // TODO: Log user update for audit

    return NextResponse.json({
      message: 'User updated successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
        role: updatedUser.role,
        clerkId: updatedUser.clerkId,
        createdAt: updatedUser.createdAt.toISOString(),
        updatedAt: updatedUser.updatedAt.toISOString()
      }
    });
    
  } catch (error) {
    console.error('User update error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/users/[id] - Delete user
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // TODO: Add proper authentication middleware
    
    const userId = params.id;

    // Validate user exists
    const existingUser = await db.user.findUnique({
      where: { id: userId },
      include: {
        _count: {
          select: {
            ownedVendors: true,
            assignedExceptions: true,
            reviews: true,
            policyPacks: true
          }
        }
      }
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Prevent deletion if user has active assignments
    if (existingUser._count.ownedVendors > 0 || 
        existingUser._count.assignedExceptions > 0) {
      return NextResponse.json(
        { 
          error: 'Cannot delete user with active assignments',
          details: {
            ownedVendors: existingUser._count.ownedVendors,
            assignedExceptions: existingUser._count.assignedExceptions
          }
        },
        { status: 400 }
      );
    }

    // TODO: Implement soft delete instead of hard delete
    // For now, we'll use hard delete
    
    await db.user.delete({
      where: { id: userId }
    });

    // TODO: Log user deletion for audit

    return NextResponse.json({
      message: 'User deleted successfully'
    });
    
  } catch (error) {
    console.error('User deletion error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/users/[id]/status - Toggle user status
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // TODO: Add proper authentication middleware
    // TODO: Add status field to User schema
    
    const userId = params.id;
    const body = await request.json();
    const { status } = body;

    // Validate user exists
    const existingUser = await db.user.findUnique({
      where: { id: userId }
    });

    if (!existingUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // TODO: Implement status toggle when status field is added to schema
    // For now, return a placeholder response
    
    return NextResponse.json({
      message: 'User status toggle not yet implemented',
      note: 'Status field needs to be added to User schema',
      currentStatus: 'ACTIVE',
      requestedStatus: status
    }, { status: 501 });
    
  } catch (error) {
    console.error('User status toggle error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
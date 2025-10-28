# 🧪 TPRM System - Functionality Testing Guide

## **Quick Start Testing**

### **1. Initial Setup Verification**
```bash
# 1. Check if server is running
curl http://localhost:3000

# 2. Verify database connection
npx tsx -e "
import { db } from './src/lib/db';
db.vendor.count().then(count => console.log('Vendors in DB:', count));
"

# 3. Check environment variables
echo "Clerk Key: ${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:0:20}..."
echo "Database: $DATABASE_URL"
```

### **2. Authentication Testing**

#### **Test 1: Landing Page Access**
- **URL**: `http://localhost:3000`
- **Expected**: See landing page with "Sign In" and "Sign Up" buttons
- **Test Steps**:
  1. Navigate to homepage
  2. Verify TPRM branding is visible
  3. Check authentication buttons are present
  4. Verify metrics cards display (≥70% STP, 50% Time Reduction, ≤2% Defect Escape)

#### **Test 2: User Registration**
- **Action**: Click "Sign Up" button
- **Expected**: Modal opens with registration form
- **Test Steps**:
  1. Enter email address
  2. Create password
  3. Complete verification process
  4. Verify redirect to dashboard

#### **Test 3: User Sign In**
- **Action**: Click "Sign In" button
- **Expected**: Modal opens with sign-in form
- **Test Steps**:
  1. Enter registered credentials
  2. Verify successful authentication
  3. Check navigation updates to show user menu
  4. Confirm redirect to dashboard

### **3. Dashboard Testing**

#### **Test 4: Dashboard Metrics**
- **URL**: `http://localhost:3000/dashboard`
- **Expected**: Dashboard with KPI cards and tabs
- **Test Steps**:
  1. Verify total vendors count displays
  2. Check active reviews count
  3. Confirm pending exceptions show
  4. Verify STP rate displays (should be ~72%)
  5. Test tab switching (Overview, Exceptions, Documents, Reports)

#### **Test 5: Dashboard Navigation**
- **Actions**: Test all navigation buttons
- **Expected**: Proper routing and page loads
- **Test Steps**:
  1. Click "Upload Document" → Should go to `/documents/upload`
  2. Click "New Review" → Should go to `/reviews/new`
  3. Click navigation menu items
  4. Verify UserButton menu works

### **4. Vendor Management Testing**

#### **Test 6: Vendor Directory**
- **URL**: `http://localhost:3000/vendors`
- **Expected**: List of vendors with filtering options
- **Test Steps**:
  1. Verify vendor list populates (should show 3 sample vendors)
  2. Check tier badges (HIGH/MEDIUM/LOW)
  3. Test search functionality
  4. Verify document counts display
  5. Check exception indicators
  6. Test "View" and "Review" buttons

#### **Test 7: Vendor Details**
- **Action**: Click "View" button on any vendor
- **Expected**: Vendor detail page (if implemented) or proper navigation
- **Note**: This may show "Page not found" - that's expected for MVP

### **5. Document Upload Testing**

#### **Test 8: Document Upload Form**
- **URL**: `http://localhost:3000/documents/upload`
- **Expected**: Upload form with file selection
- **Test Steps**:
  1. Verify form fields are present
  2. Test file selection (drag & drop and click)
  3. Select vendor from dropdown
  4. Choose document type
  5. Fill in metadata fields
  6. Test form validation

#### **Test 9: Document Upload Process**
- **Action**: Upload a test document
- **Expected**: Success message and processing confirmation
- **Test Steps**:
  1. Select a small PDF file (<1MB)
  2. Fill required fields
  3. Click "Upload Document"
  4. Verify success message appears
  5. Check processing notification

### **6. Analyst Workbench Testing**

#### **Test 10: Exception Queue**
- **URL**: `http://localhost:3000/workbench`
- **Expected**: Exception management interface
- **Test Steps**:
  1. Verify exception list loads
  2. Check tab filtering (Open, In Progress, Resolved, All)
  3. Verify exception details show when clicked
  4. Test status updates
  5. Add notes to exceptions
  6. Update exception status

#### **Test 11: Exception Management**
- **Actions**: Test exception workflow
- **Expected**: Proper status transitions
- **Test Steps**:
  1. Select an exception from the list
  2. Review exception details in sidebar
  3. Change status from "Open" to "In Progress"
  4. Add notes about the exception
  5. Click "Update Exception"
  6. Verify changes persist

### **7. Reports Testing**

#### **Test 12: Reports Dashboard**
- **URL**: `http://localhost:3000/reports`
- **Expected**: Analytics and reporting interface
- **Test Steps**:
  1. Verify portfolio summary metrics
  2. Check tier breakdown charts
  3. Test monthly trends view
  4. Review top risks section
  5. Check score distribution
  6. Test date range filtering

#### **Test 13: Report Export**
- **Actions**: Test export functionality
- **Expected**: Download initiation
- **Test Steps**:
  1. Click "Export CSV" button
  2. Click "Generate PDF" button
  3. Verify download starts (may show console logs)

### **8. API Testing**

#### **Test 14: Vendor API**
```bash
# Test vendor listing
curl -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
     http://localhost:3000/api/vendors

# Expected: JSON response with vendor list
```

#### **Test 15: Document Upload API**
```bash
# Test document upload (requires auth)
curl -X POST \
  -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
  -F "file=@test.pdf" \
  -F "vendorId=vendor_1" \
  -F "documentType=COI" \
  http://localhost:3000/api/documents/upload
```

#### **Test 16: Exceptions API**
```bash
# Test exceptions listing
curl -H "Authorization: Bearer YOUR_CLERK_TOKEN" \
     http://localhost:3000/api/exceptions
```

### **9. Database Testing**

#### **Test 17: Database Connectivity**
```bash
# Run database check
npx tsx -e "
import { db } from './src/lib/db';
(async () => {
  const vendors = await db.vendor.count();
  const documents = await db.document.count();
  const reviews = await db.review.count();
  const exceptions = await db.exception.count();
  console.log('Database Summary:');
  console.log('- Vendors:', vendors);
  console.log('- Documents:', documents);
  console.log('- Reviews:', reviews);
  console.log('- Exceptions:', exceptions);
})();
"
```

#### **Test 18: Rule Evaluation**
```bash
# Test rules engine
npx tsx -e "
import { RulesEngine, defaultPolicyPack } from './src/lib/rules-engine';
const engine = new RulesEngine(defaultPolicyPack);
console.log('Rules engine loaded successfully');
console.log('Policy pack:', defaultPolicyPack.policy.id);
console.log('Rules count:', defaultPolicyPack.rules.length);
"
```

---

## 🐛 **Common Issues & Solutions**

### **Issue 1: Clerk Authentication Not Working**
- **Symptom**: "Clerk can't detect usage of clerkMiddleware"
- **Solution**: 
  1. Check `.env.local` has correct Clerk keys
  2. Verify middleware is in `/src/middleware.ts`
  3. Restart development server

### **Issue 2: Database Connection Errors**
- **Symptom**: "Database not found" or connection errors
- **Solution**:
  1. Run `npm run db:push`
  2. Check `DATABASE_URL` in `.env.local`
  3. Verify Prisma client generated

### **Issue 3: File Upload Fails**
- **Symptom**: Upload errors or processing failures
- **Solution**:
  1. Check `/uploads` directory exists
  2. Verify file size <10MB
  3. Check file type is supported

### **Issue 4: Pages Not Loading**
- **Symptom**: 404 errors or blank pages
- **Solution**:
  1. Check file exists in correct directory
  2. Verify import statements
  3. Check for TypeScript errors

---

## ✅ **Success Criteria**

### **Minimum Viable Functionality**
- [ ] User can register and sign in
- [ ] Dashboard loads with sample data
- [ ] Vendor list displays correctly
- [ ] Document upload form works
- [ ] Analyst workbench shows exceptions
- [ ] Reports display analytics
- [ ] Navigation between pages works

### **Advanced Functionality**
- [ ] Document processing completes
- [ ] Rule evaluation works
- [ ] Exception status updates persist
- [ ] Export functionality works
- [ ] API endpoints respond correctly

---

## 📊 **Performance Benchmarks**

### **Target Metrics**
- Page load time: <3 seconds
- API response time: <1 second
- File upload processing: <30 seconds
- Database queries: <500ms

### **Testing Commands**
```bash
# Install performance testing tools
npm install -g lighthouse-cli

# Run performance audit
lighthouse http://localhost:3000 --output html --output-path ./report.html

# Check bundle size
npm run build
npm run start
```

---

## 🎯 **Go/No-Go Decision**

### **Ready for Demo If:**
- ✅ Authentication flow works end-to-end
- ✅ All main pages load without errors
- ✅ Sample data displays correctly
- ✅ Basic functionality (upload, view, update) works
- ✅ No console errors on main pages

### **Needs Fixes If:**
- ❌ Authentication fails completely
- ❌ Major pages show errors
- ❌ Database connectivity issues
- ❌ Core functionality broken

---

**🚀 Start Testing: Open http://localhost:3000 and follow the checklist above!**
# 🚀 TPRM System - Quick Start Guide

## **⚡ 5-Minute Quick Start**

### **1. Launch the Application**
```bash
# Make sure you're in the project directory
cd /home/z/my-project

# Start the development server (if not already running)
npm run dev

# Open your browser and navigate to:
http://localhost:3000
```

### **2. Create Your Account**
1. Click **"Sign Up"** button
2. Enter your email address
3. Create a password
4. Complete the verification process
5. You'll be redirected to the dashboard

### **3. Explore the Dashboard**
- **📊 View Metrics**: Check STP rate, vendor counts, exceptions
- **📋 Switch Tabs**: Overview, Exceptions, Documents, Reports
- **🔍 Navigate**: Use the top menu to explore all features

### **4. Test Core Features**

#### **Upload a Document**
1. Click **"Upload Document"** in dashboard
2. Fill in the form:
   - Select a vendor from dropdown
   - Choose document type (COI, SOC2, etc.)
   - Upload a small PDF file
   - Add metadata (dates, issuer, etc.)
3. Click **"Upload Document"**
4. Wait for success message

#### **Manage Exceptions**
1. Navigate to **"Workbench"** in top menu
2. View the exception queue
3. Click on any exception to see details
4. Update status and add notes
5. Click **"Update Exception"**

#### **View Reports**
1. Navigate to **"Reports"** in top menu
2. Explore portfolio analytics
3. Check monthly trends
4. Test export functionality

---

## 🎯 **Key Features to Test**

### **✅ Must-Test Features**
- [ ] **Authentication**: Sign up → Sign in → Navigate
- [ ] **Dashboard**: View metrics, switch tabs
- [ ] **Vendors**: Browse vendor list, use search
- [ ] **Document Upload**: Upload a test document
- [ ] **Workbench**: Update exception status
- [ ] **Reports**: View analytics, test export

### **🔍 What You Should See**
- **3 Sample Vendors**: Acme Corp (HIGH), Tech Solutions (MEDIUM), Global Services (LOW)
- **5 Sample Documents**: SOC2, ISO27001, PCI, COI files
- **1 Sample Exception**: P1 priority item for testing
- **Dashboard Metrics**: ~72% STP rate, sample counts

---

## 🛠️ **Troubleshooting**

### **If Authentication Fails**
```bash
# Check environment variables
cat .env.local | grep CLERK

# Restart development server
npm run dev
```

### **If Pages Don't Load**
```bash
# Check for TypeScript errors
npm run lint

# Restart development server
npm run dev
```

### **If Database Issues**
```bash
# Reset database
npm run db:push
npx tsx prisma/seed.ts
```

---

## 📊 **Sample Data Overview**

### **Vendors Available**
1. **Acme Corporation** (HIGH tier) - 2 documents, 1 exception
2. **Tech Solutions Inc** (MEDIUM tier) - 2 documents, 0 exceptions  
3. **Global Services LLC** (LOW tier) - 1 document, 0 exceptions

### **Documents Available**
- **SOC2 Reports**: Acme Corporation
- **ISO27001 Certificate**: Tech Solutions Inc
- **PCI DSS Certificate**: Global Services LLC
- **COI Documents**: Acme Corp, Tech Solutions Inc

### **Rules Active**
- **SOC_RECENCY**: Checks SOC report age (12 months)
- **COI_ACTIVE_AT_REVIEW**: Verifies insurance coverage
- **COI_MIN_AGGREGATE**: Validates coverage amounts
- **REQUIRED_DOCS_PRESENT**: Ensures document completeness

---

## 🎉 **Success Indicators**

### **✅ System Working If:**
- Homepage loads with TPRM branding
- Sign up/sign in modals appear
- Dashboard shows metrics and sample data
- All navigation menu items work
- Document upload form accepts files
- Workbench shows exception list
- Reports display analytics

### **🚀 Ready for Demo If:**
- You can create an account and sign in
- Dashboard loads without errors
- You can upload a document successfully
- Exception management works
- Reports generate correctly

---

## 📞 **Need Help?**

### **Quick Commands**
```bash
# Check server status
curl http://localhost:3000

# View logs
tail -f dev.log

# Restart everything
npm run dev
```

### **Documentation**
- **Full Guide**: `README.md`
- **Implementation Details**: `IMPLEMENTATION_CHECKLIST.md`
- **Testing Procedures**: `FUNCTIONALITY_TESTING.md`
- **Project Status**: `PROJECT_STATUS.md`

---

## 🎯 **You're Ready!**

**Your TPRM Q&A Monitoring & Testing system is now fully operational!**

1. **Open**: http://localhost:3000
2. **Sign Up**: Create your account
3. **Explore**: Test all the features
4. **Demo**: Show stakeholders the system

**🚀 Congratulations! You now have a production-grade TPRM monitoring system!**
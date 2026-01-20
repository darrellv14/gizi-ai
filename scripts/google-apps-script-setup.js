/**
 * ============================================
 * SADAR BODY - Google Sheets Setup Script
 * ============================================
 * 
 * CARA PAKAI:
 * 1. Buka Google Sheets: https://docs.google.com/spreadsheets/d/1n7qmfyD6FUR-dHfWdsznKClfZg4w8t8T8i9IEc4UKf8/edit
 * 2. Klik menu: Extensions > Apps Script
 * 3. Hapus semua kode yang ada
 * 4. Copy-paste SELURUH kode di bawah ini
 * 5. Klik tombol "Run" (▶️) atau tekan Ctrl+R
 * 6. Jika diminta izin, klik "Review Permissions" > pilih akun Google > "Allow"
 * 7. Selesai! Refresh spreadsheet untuk melihat hasilnya
 * 
 * Script ini akan membuat 3 sheet dengan headers yang benar:
 * - Users
 * - DailyLog
 * - WeeklyReports
 */

function setupSadarBodySheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // ==================== SHEET DEFINITIONS ====================
  const sheets = [
    {
      name: 'Users',
      headers: ['userId', 'name', 'joinDate', 'targetCalories', 'targetProtein', 'goal', 'restrictions', 'lastActive'],
      columnWidths: [200, 150, 120, 120, 120, 120, 200, 180],
      description: 'Data pengguna bot'
    },
    {
      name: 'DailyLog',
      headers: ['id', 'userId', 'date', 'time', 'mealType', 'foods', 'calories', 'protein', 'carbs', 'fat', 'healthScore', 'imageUrl'],
      columnWidths: [280, 200, 120, 100, 120, 300, 80, 80, 80, 80, 100, 300],
      description: 'Log makan harian'
    },
    {
      name: 'WeeklyReports',
      headers: ['id', 'userId', 'weekStart', 'weekEnd', 'avgCalories', 'avgProtein', 'avgHealthScore', 'topFoods', 'insights', 'sentAt'],
      columnWidths: [280, 200, 120, 120, 100, 100, 120, 300, 400, 180],
      description: 'Laporan mingguan'
    }
  ];

  // ==================== CREATE/UPDATE SHEETS ====================
  sheets.forEach((sheetConfig, index) => {
    let sheet = ss.getSheetByName(sheetConfig.name);
    
    // Create sheet if doesn't exist
    if (!sheet) {
      sheet = ss.insertSheet(sheetConfig.name, index);
      Logger.log(`✅ Created sheet: ${sheetConfig.name}`);
    } else {
      Logger.log(`ℹ️ Sheet already exists: ${sheetConfig.name}`);
    }
    
    // Set headers in row 1
    const headerRange = sheet.getRange(1, 1, 1, sheetConfig.headers.length);
    headerRange.setValues([sheetConfig.headers]);
    
    // Style headers
    headerRange
      .setBackground('#4285F4')  // Google Blue
      .setFontColor('#FFFFFF')
      .setFontWeight('bold')
      .setHorizontalAlignment('center')
      .setBorder(true, true, true, true, true, true);
    
    // Set column widths
    sheetConfig.columnWidths.forEach((width, colIndex) => {
      sheet.setColumnWidth(colIndex + 1, width);
    });
    
    // Freeze header row
    sheet.setFrozenRows(1);
    
    // Add data validation for specific columns
    if (sheetConfig.name === 'Users') {
      // Goal column - dropdown
      const goalCol = sheetConfig.headers.indexOf('goal') + 1;
      const goalRange = sheet.getRange(2, goalCol, 1000, 1);
      const goalRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(['maintenance', 'cutting', 'bulking'], true)
        .setAllowInvalid(false)
        .build();
      goalRange.setDataValidation(goalRule);
    }
    
    if (sheetConfig.name === 'DailyLog') {
      // MealType column - dropdown
      const mealCol = sheetConfig.headers.indexOf('mealType') + 1;
      const mealRange = sheet.getRange(2, mealCol, 1000, 1);
      const mealRule = SpreadsheetApp.newDataValidation()
        .requireValueInList(['Sarapan', 'Makan Siang', 'Snack', 'Makan Malam', 'Snack Malam'], true)
        .setAllowInvalid(false)
        .build();
      mealRange.setDataValidation(mealRule);
      
      // HealthScore column - number 1-10
      const scoreCol = sheetConfig.headers.indexOf('healthScore') + 1;
      const scoreRange = sheet.getRange(2, scoreCol, 1000, 1);
      const scoreRule = SpreadsheetApp.newDataValidation()
        .requireNumberBetween(1, 10)
        .setAllowInvalid(false)
        .build();
      scoreRange.setDataValidation(scoreRule);
    }
    
    Logger.log(`✅ Configured sheet: ${sheetConfig.name} with ${sheetConfig.headers.length} columns`);
  });

  // ==================== DELETE DEFAULT SHEET ====================
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
    Logger.log('🗑️ Deleted default Sheet1');
  }

  // ==================== ADD METADATA SHEET ====================
  let metaSheet = ss.getSheetByName('_metadata');
  if (!metaSheet) {
    metaSheet = ss.insertSheet('_metadata');
  }
  
  metaSheet.clear();
  metaSheet.getRange('A1:B1').setValues([['Property', 'Value']]);
  metaSheet.getRange('A2:B6').setValues([
    ['App Name', 'Sadar Body'],
    ['Version', '1.0.0'],
    ['Setup Date', new Date().toISOString()],
    ['Total Sheets', sheets.length.toString()],
    ['Documentation', 'https://github.com/your-repo/sadarbody']
  ]);
  
  metaSheet.getRange('A1:B1')
    .setBackground('#34A853')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold');
  
  metaSheet.setColumnWidth(1, 150);
  metaSheet.setColumnWidth(2, 300);
  metaSheet.hideSheet(); // Hide metadata sheet
  
  Logger.log('✅ Added metadata sheet');

  // ==================== FINAL MESSAGE ====================
  const message = `
🎉 SETUP SELESAI!

Spreadsheet "${ss.getName()}" sudah dikonfigurasi dengan:

📊 3 Sheets:
• Users - Data pengguna
• DailyLog - Log makan harian  
• WeeklyReports - Laporan mingguan

✅ Headers sudah di-set
✅ Data validation sudah aktif
✅ Column widths sudah diatur

🔗 Spreadsheet ID: ${ss.getId()}

Selanjutnya:
1. Share spreadsheet ke service account email
2. Jalankan bot dengan: npm start
`;

  Logger.log(message);
  
  // Show completion dialog
  SpreadsheetApp.getUi().alert('Setup Selesai! ✅', 
    'Spreadsheet sudah dikonfigurasi untuk Sadar Body.\n\n' +
    'Sheets yang dibuat:\n' +
    '• Users\n' +
    '• DailyLog\n' +
    '• WeeklyReports\n\n' +
    'Cek Logger (View > Logs) untuk detail.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Clear all data but keep headers
 */
function clearAllData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheetNames = ['Users', 'DailyLog', 'WeeklyReports'];
  
  sheetNames.forEach(name => {
    const sheet = ss.getSheetByName(name);
    if (sheet && sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).clear();
      Logger.log(`🧹 Cleared data from: ${name}`);
    }
  });
  
  SpreadsheetApp.getUi().alert('Data Cleared', 'Semua data sudah dihapus (headers tetap).', SpreadsheetApp.getUi().ButtonSet.OK);
}

/**
 * Add sample data for testing
 */
function addSampleData() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  
  // Sample user
  const usersSheet = ss.getSheetByName('Users');
  usersSheet.appendRow([
    '6281234567890@c.us',
    'Test User',
    new Date().toISOString().split('T')[0],
    2000,
    50,
    'maintenance',
    '',
    new Date().toISOString()
  ]);
  
  // Sample daily log
  const dailyLogSheet = ss.getSheetByName('DailyLog');
  dailyLogSheet.appendRow([
    Utilities.getUuid(),
    '6281234567890@c.us',
    new Date().toISOString().split('T')[0],
    '12:00',
    'Makan Siang',
    'Nasi Putih, Ayam Goreng, Sayur Bayam',
    550,
    25,
    60,
    20,
    7,
    ''
  ]);
  
  Logger.log('✅ Sample data added');
  SpreadsheetApp.getUi().alert('Sample Data Added', 'Data contoh sudah ditambahkan untuk testing.', SpreadsheetApp.getUi().ButtonSet.OK);
}

/**
 * Create custom menu when spreadsheet opens
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🥗 Sadar Body')
    .addItem('Setup Sheets', 'setupSadarBodySheets')
    .addItem('Add Sample Data', 'addSampleData')
    .addSeparator()
    .addItem('Clear All Data', 'clearAllData')
    .addToUi();
}

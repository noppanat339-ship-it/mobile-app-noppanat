/**
 * mock-data.js - ข้อมูลจำลองสำหรับระบบ Small Library Management System
 * ตรงตาม Wireframe ทั้ง 7 หน้าจอ (สอดคล้องกับภาพ Mobile Wireframe ต้นแบบ 100%)
 */

const INITIAL_CATEGORIES = [
  "ทั้งหมด",
  "เทคโนโลยี",
  "ประวัติศาสตร์",
  "วิทยาศาสตร์",
  "วรรณกรรม",
  "บริหารธุรกิจ",
  "การพัฒนาตนเอง"
];

const INITIAL_MEMBERS = [
  {
    id: "M-001",
    name: "นายสมศักดิ์ รักเรียน",
    phone: "081-234-5678",
    email: "somsak@example.com",
    department: "แผนกเทคโนโลยีสารสนเทศ"
  },
  {
    id: "M-002",
    name: "นางสาวพิมพ์ชนก มีสุข",
    phone: "082-345-6789",
    email: "pimchanok@example.com",
    department: "แผนกการบัญชี"
  },
  {
    id: "M-003",
    name: "นายวิชัย ขยันเรียน",
    phone: "083-456-7890",
    email: "wichai@example.com",
    department: "แผนกวิศวกรรมคอมพิวเตอร์"
  },
  {
    id: "M-004",
    name: "นางสาวสมหญิง จริงใจ",
    phone: "084-567-8901",
    email: "somying@example.com",
    department: "แผนกการตลาด"
  },
  {
    id: "M-005",
    name: "นายธนกฤต วิทยา",
    phone: "085-678-9012",
    email: "thanakrit@example.com",
    department: "แผนกการเงิน"
  }
];

// ข้อมูลหนังสือตาม Wireframe: รวมทั้งหมด 7 เล่ม (พร้อมยืม 3 เล่ม, ถูกยืม 4 เล่ม)
const INITIAL_BOOKS = [
  {
    id: 1,
    code: "BK-001",
    isbn: "978-616-1234-01-1",
    title: "คู่มือการพัฒนาเว็บแอป",
    author: "สมชาย ใจดี",
    category: "เทคโนโลยี",
    totalCopies: 5,
    borrowedCopies: 2, // Available = 3 เล่ม (พร้อมยืม 3/5)
    location: "ชั้น 2 ตู้ A-01",
    description: "เรียนรู้การพัฒนาเว็บแอปพลิเคชันสมัยใหม่ด้วย HTML5, CSS3, JavaScript และหลักการ Responsive Web Design"
  },
  {
    id: 2,
    code: "BK-002",
    isbn: "978-616-1234-02-8",
    title: "ประวัติศาสตร์โลกฉบับย่อ",
    author: "John Doe",
    category: "ประวัติศาสตร์",
    totalCopies: 2,
    borrowedCopies: 2, // Available = 0 เล่ม (ถูกยืมหมด 0/2)
    location: "ชั้น 1 ตู้ H-03",
    description: "สรุปเหตุการณ์และไทม์ไลน์สำคัญในประวัติศาสตร์มนุษยชาติตั้งแต่อดีตจนถึงยุคปัจจุบัน เข้าใจง่าย"
  }
];

// รายการประวัติยืม-คืนตาม Wireframe Screen 7
const INITIAL_TRANSACTIONS = [
  {
    id: "TRX-101",
    bookId: 1,
    bookTitle: "คู่มือการพัฒนาเว็บแอป",
    memberId: "M-001",
    memberName: "นายสมศักดิ์ รักเรียน",
    borrowDate: "2026-10-20",
    dueDate: "2026-10-27",
    returnDate: "2026-10-27",
    status: "returned", // คืนแล้ว
    note: "คืนตรงเวลา สภาพสมบูรณ์"
  },
  {
    id: "TRX-102",
    bookId: 2,
    bookTitle: "ประวัติศาสตร์โลกฉบับย่อ",
    memberId: "M-002",
    memberName: "นางสาวพิมพ์ชนก มีสุข",
    borrowDate: "2026-10-25",
    dueDate: "2026-11-01",
    returnDate: null,
    status: "borrowed", // ยังไม่คืน (ส่งเกินกำหนด)
    note: "เกินกำหนดส่ง ติดตามแจ้งเตือนแล้ว"
  },
  {
    id: "TRX-103",
    bookId: 1,
    bookTitle: "คู่มือการพัฒนาเว็บแอป",
    memberId: "M-003",
    memberName: "นายวิชัย ขยันเรียน",
    borrowDate: "2026-11-01",
    dueDate: "2026-11-08",
    returnDate: null,
    status: "borrowed", // ยังไม่คืน
    note: "อยู่ระหว่างการยืม"
  },
  {
    id: "TRX-104",
    bookId: 2,
    bookTitle: "ประวัติศาสตร์โลกฉบับย่อ",
    memberId: "M-001",
    memberName: "นายสมศักดิ์ รักเรียน",
    borrowDate: "2026-11-10",
    dueDate: "2026-11-17",
    returnDate: null,
    status: "borrowed", // ยังไม่คืน
    note: "ครบกำหนดวันนี้"
  }
];

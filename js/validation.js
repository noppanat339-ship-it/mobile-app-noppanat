/**
 * validation.js - โมดูลตรวจสอบความถูกต้องของข้อมูล (Form Validation)
 * ตรวจสอบความถูกต้องของข้อมูลและเงื่อนไขการทำงานในฝั่ง Client
 */

const Validator = {
  /**
   * ลบข้อความแจ้งเตือนความผิดพลาดทั้งหมดในฟอร์ม
   * @param {HTMLFormElement} formElement
   */
  clearFormErrors(formElement) {
    if (!formElement) return;
    const errorElements = formElement.querySelectorAll('.form-error-msg');
    errorElements.forEach(el => el.remove());

    const invalidInputs = formElement.querySelectorAll('.is-invalid');
    invalidInputs.forEach(input => input.classList.remove('is-invalid'));
  },

  /**
   * แสดงข้อความแจ้งเตือนข้อผิดพลาดใต้ช่องกรอกข้อมูล
   * @param {HTMLElement} inputElement
   * @param {string} message
   */
  showFieldError(inputElement, message) {
    if (!inputElement) return;
    inputElement.classList.add('is-invalid');

    // ตรวจสอบว่ามี error message อยู่แล้วหรือไม่
    let errorContainer = inputElement.parentElement.querySelector('.form-error-msg');
    if (!errorContainer) {
      errorContainer = document.createElement('div');
      errorContainer.className = 'form-error-msg text-danger text-sm mt-1';
      inputElement.parentElement.appendChild(errorContainer);
    }
    errorContainer.textContent = message;
  },

  /**
   * ตรวจสอบฟอร์มเพิ่ม/แก้ไขหนังสือ (จัดการข้อมูลหนังสือ)
   * @param {Object} data ข้อมูลจากฟอร์ม { title, author, category, totalCopies, currentBorrowed }
   * @returns {{ isValid: boolean, errors: Object }}
   */
  validateBookForm(data) {
    const errors = {};

    // 1. ตรวจสอบชื่อหนังสือ
    if (!data.title || data.title.trim() === '') {
      errors.title = 'กรุณาระบุชื่อหนังสือ';
    } else if (data.title.trim().length < 2) {
      errors.title = 'ชื่อหนังสือต้องมีความยาวอย่างน้อย 2 ตัวอักษร';
    }

    // 2. ตรวจสอบชื่อผู้แต่ง
    if (!data.author || data.author.trim() === '') {
      errors.author = 'กรุณาระบุชื่อผู้แต่ง';
    }

    // 3. ตรวจสอบหมวดหมู่
    if (!data.category || data.category.trim() === '' || data.category === 'ทั้งหมด') {
      errors.category = 'กรุณาเลือกหมวดหมู่หนังสือ';
    }

    // 4. ตรวจสอบจำนวนหนังสือ (ต้องไม่ติดลบ และเป็นจำนวนเต็มบวก)
    const totalCopiesNum = parseInt(data.totalCopies, 10);
    if (isNaN(totalCopiesNum)) {
      errors.totalCopies = 'กรุณากรอกจำนวนเล่มเป็นตัวเลข';
    } else if (totalCopiesNum <= 0) {
      errors.totalCopies = 'จำนวนหนังสือต้องมากกว่า 0 เล่ม (ห้ามติดลบหรือเป็นศูนย์)';
    } else if (data.currentBorrowed !== undefined && totalCopiesNum < data.currentBorrowed) {
      // กรณีกำลังแก้ไขหนังสือ จำนวนรวมต้องไม่น้อยกว่าจำนวนที่ถูกยืมอยู่ในปัจจุบัน
      errors.totalCopies = `ไม่สามารถลดจำนวนหนังสือให้น้อยกว่าเล่มที่กำลังถูกยืม (${data.currentBorrowed} เล่ม) ได้`;
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  /**
   * ตรวจสอบฟอร์มบันทึกการยืมหนังสือ (บันทึกการยืม)
   * @param {Object} data { memberId, bookId, availableCopies, borrowDate, dueDate }
   * @returns {{ isValid: boolean, errors: Object }}
   */
  validateBorrowForm(data) {
    const errors = {};

    // 1. ตรวจสอบสมาชิกผู้ยืม
    if (!data.memberId || data.memberId === '') {
      errors.memberId = 'กรุณาเลือกหรือระบุสมาชิกผู้ยืม';
    }

    // 2. ตรวจสอบหนังสือที่ต้องการยืม
    if (!data.bookId || data.bookId === '') {
      errors.bookId = 'กรุณาเลือกหนังสือที่ต้องการยืม';
    } else {
      // 3. ตรวจสอบจำนวนพร้อมให้ยืม (Available > 0)
      const available = parseInt(data.availableCopies, 10);
      if (isNaN(available) || available <= 0) {
        errors.bookId = 'หนังสือเล่มนี้ถูกยืมหมดแล้ว ไม่สามารถทำรายการยืมได้';
      }
    }

    // 4. ตรวจสอบวันที่ยืม
    if (!data.borrowDate) {
      errors.borrowDate = 'กรุณาระบุวันที่ยืม';
    }

    // 5. ตรวจสอบวันกำหนดคืน
    if (!data.dueDate) {
      errors.dueDate = 'กรุณาระบุกำหนดวันคืน';
    } else if (data.borrowDate && new Date(data.dueDate) < new Date(data.borrowDate)) {
      errors.dueDate = 'กำหนดวันคืนต้องไม่เกิดขึ้นก่อนวันที่ยืม';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  },

  /**
   * ตรวจสอบฟอร์มเข้าสู่ระบบผู้ดูแล (เข้าสู่ระบบ)
   * @param {Object} data { username, password }
   * @returns {{ isValid: boolean, errors: Object }}
   */
  validateLoginForm(data) {
    const errors = {};

    if (!data.username || data.username.trim() === '') {
      errors.username = 'กรุณากรอกชื่อผู้ใช้ (Username)';
    }

    if (!data.password || data.password.trim() === '') {
      errors.password = 'กรุณากรอกรหัสผ่าน (Password)';
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    };
  }
};

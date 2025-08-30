// app.js
class FinanceTracker {
  constructor() {
    this.transactions = this.loadData("transactions") || [];
    this.goals = this.loadData("goals") || [];
    this.expenseChart = null;
    this.trendChart = null;
    this.showAllTransactionsFlag = false;

    this.init();
  }

  init() {
    this.setupEventListeners();
    this.setCurrentDate();
    this.updateCategoryOptions();
    this.renderAll();
  }

  setupEventListeners() {
    document
      .getElementById("transaction-form")
      .addEventListener("submit", (e) => {
        e.preventDefault();
        this.addTransaction();
      });

    document.getElementById("goal-form").addEventListener("submit", (e) => {
      e.preventDefault();
      this.addGoal();
    });

    document.getElementById("type").addEventListener("change", () => {
      this.updateCategoryOptions();
    });

    // Smooth scrolling for navigation
    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute("href"));
        if (target) {
          target.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        }
      });
    });
  }

  renderAll() {
    this.renderDashboard();
    this.renderTransactions();
    this.renderGoals();
    this.renderCharts();
  }

  renderDashboard() {
    const income = this.transactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);

    const expenses = this.transactions
      .filter((t) => t.type === "expense")
      .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expenses;
    const savingsRate = income > 0 ? ((balance / income) * 100).toFixed(1) : 0;

    // Update stats with animation
    this.animateValue("total-income", income, true);
    this.animateValue("total-expenses", expenses, true);
    this.animateValue("net-balance", balance, true);
    this.animateValue("savings-rate", savingsRate, false, "%");

    // Update balance styling
    const balanceElement = document.getElementById("net-balance");
    const balanceIcon = document.getElementById("balance-icon");

    if (balance >= 0) {
      balanceElement.className = "stats-value text-success";
      balanceIcon.className = "stats-icon bg-info";
    } else {
      balanceElement.className = "stats-value text-danger";
      balanceIcon.className = "stats-icon bg-danger";
    }
  }

  renderTransactions() {
    const container = document.getElementById("transactions-container");
    const placeholder = document.getElementById("transactions-placeholder");
    const table = document.getElementById("transactions-table");
    const tbody = document.getElementById("transactions-list");

    if (this.transactions.length === 0) {
      placeholder.style.display = "block";
      table.style.display = "none";
      return;
    }

    placeholder.style.display = "none";
    table.style.display = "block";
    tbody.innerHTML = "";

    const transactionsToShow = this.showAllTransactionsFlag
      ? this.transactions
      : this.transactions.slice(-10);

    transactionsToShow
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .forEach((transaction, index) => {
        const row = document.createElement("tr");
        row.className = `transaction-${transaction.type} fade-in`;
        row.style.animationDelay = `${index * 0.1}s`;

        row.innerHTML = `
                    <td>
                        <div class="d-flex align-items-center">
                            <i class="fas fa-calendar-day me-2 text-muted"></i>
                            ${this.formatDate(transaction.date)}
                        </div>
                    </td>
                    <td>
                        <span class="badge bg-${
                          transaction.type === "income" ? "success" : "danger"
                        }">
                            <i class="fas fa-${
                              transaction.type === "income" ? "plus" : "minus"
                            } me-1"></i>
                            ${
                              transaction.type.charAt(0).toUpperCase() +
                              transaction.type.slice(1)
                            }
                        </span>
                    </td>
                    <td>
                        <div class="d-flex align-items-center">
                            <i class="fas fa-${this.getCategoryIcon(
                              transaction.category
                            )} me-2 text-muted"></i>
                            ${this.formatCategory(transaction.category)}
                        </div>
                    </td>
                    <td class="fw-bold ${
                      transaction.type === "income"
                        ? "text-success"
                        : "text-danger"
                    }">
                        <i class="fas fa-${
                          transaction.type === "income" ? "plus" : "minus"
                        } me-1"></i>
                        ${this.formatCurrency(transaction.amount)}
                    </td>
                    <td>
                        <span class="text-muted">${
                          transaction.description || "-"
                        }</span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-outline-danger" onclick="tracker.deleteTransaction(${
                          transaction.id
                        })" 
                                title="Delete transaction">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                `;
        tbody.appendChild(row);
      });
  }

  renderGoals() {
    const container = document.getElementById("goals-container");
    const placeholder = document.getElementById("goals-placeholder");
    const goalsList = document.getElementById("goals-list");

    if (this.goals.length === 0) {
      placeholder.style.display = "block";
      goalsList.style.display = "none";
      return;
    }

    placeholder.style.display = "none";
    goalsList.style.display = "block";
    goalsList.innerHTML = "";

    this.goals.forEach((goal, index) => {
      const progress = Math.min(
        (goal.currentAmount / goal.targetAmount) * 100,
        100
      );
      const daysLeft = Math.ceil(
        (new Date(goal.targetDate) - new Date()) / (1000 * 60 * 60 * 24)
      );
      const isOverdue = daysLeft < 0;

      const goalElement = document.createElement("div");
      goalElement.className = "card goal-card fade-in mb-3";
      goalElement.style.animationDelay = `${index * 0.2}s`;

      goalElement.innerHTML = `
                <div class="card-body">
                    <div class="d-flex justify-content-between align-items-start mb-3">
                        <div>
                            <h5 class="card-title mb-1">
                                <i class="fas fa-bullseye me-2 text-primary"></i>
                                ${goal.name}
                            </h5>
                            <p class="text-muted mb-0">
                                <i class="fas fa-calendar me-1"></i>
                                Target: ${this.formatDate(goal.targetDate)}
                                <span class="badge bg-${
                                  isOverdue
                                    ? "danger"
                                    : daysLeft <= 30
                                    ? "warning"
                                    : "info"
                                } ms-2">
                                    ${
                                      isOverdue
                                        ? `${Math.abs(daysLeft)} days overdue`
                                        : `${daysLeft} days left`
                                    }
                                </span>
                            </p>
                        </div>
                        <button class="btn btn-sm btn-outline-danger" onclick="tracker.deleteGoal(${
                          goal.id
                        })" 
                                title="Delete goal">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                    
                    <div class="row align-items-center">
                        <div class="col-md-8">
                            <div class="mb-2">
                                <div class="d-flex justify-content-between align-items-center">
                                    <span class="text-muted">Progress</span>
                                    <span class="fw-bold">${progress.toFixed(
                                      1
                                    )}%</span>
                                </div>
                                <div class="progress mt-1">
                                    <div class="progress-bar ${
                                      progress >= 100 ? "bg-success" : ""
                                    }" 
                                         role="progressbar" 
                                         style="width: ${Math.min(
                                           progress,
                                           100
                                         )}%"
                                         aria-valuenow="${progress}" 
                                         aria-valuemin="0" 
                                         aria-valuemax="100">
                                    </div>
                                </div>
                            </div>
                            <div class="d-flex justify-content-between text-sm">
                                <span class="text-success fw-bold">${this.formatCurrency(
                                  goal.currentAmount
                                )}</span>
                                <span class="text-muted">of ${this.formatCurrency(
                                  goal.targetAmount
                                )}</span>
                            </div>
                        </div>
                        <div class="col-md-4 mt-3 mt-md-0">
                            <div class="input-group">
                                <span class="input-group-text">₹</span>
                                <input type="number" 
                                       class="form-control form-control-sm" 
                                       placeholder="Add amount" 
                                       id="add-amount-${goal.id}" 
                                       step="0.01">
                                <button class="btn btn-primary btn-sm" onclick="tracker.addToGoal(${
                                  goal.id
                                })">
                                    <i class="fas fa-plus"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
      goalsList.appendChild(goalElement);
    });
  }

  renderCharts() {
    this.renderExpenseChart();
    this.renderTrendChart();
  }

  renderExpenseChart() {
    const expenses = this.transactions.filter((t) => t.type === "expense");
    const placeholder = document.getElementById("expense-chart-placeholder");
    const canvas = document.getElementById("expense-chart");

    if (expenses.length === 0) {
      placeholder.style.display = "block";
      canvas.style.display = "none";
      if (this.expenseChart) {
        this.expenseChart.destroy();
        this.expenseChart = null;
      }
      return;
    }

    placeholder.style.display = "none";
    canvas.style.display = "block";

    if (this.expenseChart) {
      this.expenseChart.destroy();
    }

    const categoryTotals = expenses.reduce((acc, transaction) => {
      acc[transaction.category] =
        (acc[transaction.category] || 0) + transaction.amount;
      return acc;
    }, {});

    const ctx = canvas.getContext("2d");
    this.expenseChart = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: Object.keys(categoryTotals).map(this.formatCategory),
        datasets: [
          {
            data: Object.values(categoryTotals),
            backgroundColor: [
              "#EF4444",
              "#F59E0B",
              "#10B981",
              "#3B82F6",
              "#8B5CF6",
              "#F97316",
              "#EC4899",
              "#6B7280",
              "#14B8A6",
              "#F59E0B",
            ],
            borderWidth: 2,
            borderColor: "#ffffff",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              padding: 20,
              usePointStyle: true,
              font: {
                size: 12,
                weight: "500",
              },
            },
          },
          tooltip: {
            callbacks: {
              label: (context) => {
                const percentage = (
                  (context.parsed /
                    Object.values(categoryTotals).reduce((a, b) => a + b, 0)) *
                  100
                ).toFixed(1);
                return `${context.label}: ${this.formatCurrency(
                  context.parsed
                )} (${percentage}%)`;
              },
            },
          },
        },
      },
    });
  }

  renderTrendChart() {
    const placeholder = document.getElementById("trend-chart-placeholder");
    const canvas = document.getElementById("trend-chart");

    // Check if we have data from multiple months
    const monthlyData = this.getMonthlyData();
    const months = Object.keys(monthlyData).sort();

    if (months.length < 2) {
      placeholder.style.display = "block";
      canvas.style.display = "none";
      if (this.trendChart) {
        this.trendChart.destroy();
        this.trendChart = null;
      }
      return;
    }

    placeholder.style.display = "none";
    canvas.style.display = "block";

    if (this.trendChart) {
      this.trendChart.destroy();
    }

    const incomeData = months.map((month) => monthlyData[month].income);
    const expenseData = months.map((month) => monthlyData[month].expenses);

    const ctx = canvas.getContext("2d");
    this.trendChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: months.map((month) => {
          const [year, monthNum] = month.split("-");
          return new Date(year, monthNum - 1).toLocaleDateString("en-US", {
            month: "short",
            year: "numeric",
          });
        }),
        datasets: [
          {
            label: "Income",
            data: incomeData,
            borderColor: "#10B981",
            backgroundColor: "rgba(16, 185, 129, 0.1)",
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: "#10B981",
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2,
            pointRadius: 6,
          },
          {
            label: "Expenses",
            data: expenseData,
            borderColor: "#EF4444",
            backgroundColor: "rgba(239, 68, 68, 0.1)",
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: "#EF4444",
            pointBorderColor: "#ffffff",
            pointBorderWidth: 2,
            pointRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: "top",
            labels: {
              padding: 20,
              usePointStyle: true,
              font: {
                size: 12,
                weight: "500",
              },
            },
          },
          tooltip: {
            mode: "index",
            intersect: false,
            callbacks: {
              label: (context) => {
                return `${context.dataset.label}: ${this.formatCurrency(
                  context.parsed.y
                )}`;
              },
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: "rgba(0, 0, 0, 0.05)",
            },
            ticks: {
              callback: function (value) {
                return "₹" + value.toFixed(0);
              },
              font: {
                size: 11,
              },
            },
          },
          x: {
            grid: {
              color: "rgba(0, 0, 0, 0.05)",
            },
            ticks: {
              font: {
                size: 11,
              },
            },
          },
        },
        interaction: {
          mode: "nearest",
          axis: "x",
          intersect: false,
        },
      },
    });
  }

  // Utility Methods
  getMonthlyData() {
    return this.transactions.reduce((acc, transaction) => {
      const month = transaction.date.substring(0, 7);
      if (!acc[month]) {
        acc[month] = { income: 0, expenses: 0 };
      }
      acc[month][transaction.type === "income" ? "income" : "expenses"] +=
        transaction.amount;
      return acc;
    }, {});
  }

  getCategoryIcon(category) {
    const icons = {
      food: "utensils",
      transport: "car",
      entertainment: "film",
      shopping: "shopping-bag",
      bills: "receipt",
      health: "heartbeat",
      education: "graduation-cap",
      salary: "briefcase",
      freelance: "laptop",
      investment: "chart-line",
      business: "building",
      gift: "gift",
      other: "ellipsis-h",
    };
    return icons[category] || "tag";
  }

  animateValue(elementId, finalValue, isCurrency = false, suffix = "") {
    const element = document.getElementById(elementId);
    const startValue = 0;
    const duration = 1000;
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      const currentValue =
        startValue + (finalValue - startValue) * this.easeOutQuart(progress);

      if (isCurrency) {
        element.textContent = this.formatCurrency(currentValue);
      } else {
        element.textContent = currentValue.toFixed(1) + suffix;
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }

  easeOutQuart(t) {
    return 1 - --t * t * t * t;
  }

  showAllTransactions() {
    this.showAllTransactionsFlag = !this.showAllTransactionsFlag;
    this.renderTransactions();

    const button = document.querySelector(
      '[onclick="tracker.showAllTransactions()"]'
    );
    button.innerHTML = this.showAllTransactionsFlag
      ? '<i class="fas fa-eye-slash me-1"></i>Show Less'
      : '<i class="fas fa-eye me-1"></i>View All';
  }

  refreshData() {
    this.renderAll();
    this.showToast("Data refreshed successfully!", "success");
  }

  showToast(message, type = "info") {
    const toastContainer = document.querySelector(".toast-container");
    const toastId = "toast-" + Date.now();

    const bgClass =
      {
        success: "bg-success",
        error: "bg-danger",
        warning: "bg-warning",
        info: "bg-info",
      }[type] || "bg-info";

    const iconClass =
      {
        success: "fa-check-circle",
        error: "fa-exclamation-circle",
        warning: "fa-exclamation-triangle",
        info: "fa-info-circle",
      }[type] || "fa-info-circle";

    const toastHTML = `
            <div id="${toastId}" class="toast align-items-center text-white ${bgClass} border-0" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex">
                    <div class="toast-body d-flex align-items-center">
                        <i class="fas ${iconClass} me-2"></i>
                        ${message}
                    </div>
                    <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
                </div>
            </div>
        `;

    toastContainer.insertAdjacentHTML("beforeend", toastHTML);

    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, {
      autohide: true,
      delay: 4000,
    });

    toast.show();

    toastElement.addEventListener("hidden.bs.toast", () => {
      toastElement.remove();
    });
  }

  // Rest of the methods remain the same but with improved error handling and UX
  addTransaction() {
    try {
      const transaction = {
        id: Date.now(),
        type: document.getElementById("type").value,
        amount: parseFloat(document.getElementById("amount").value),
        category: document.getElementById("category").value,
        date: document.getElementById("date").value,
        description: document.getElementById("description").value.trim() || "",
      };

      if (!transaction.amount || transaction.amount <= 0) {
        this.showToast("Please enter a valid amount", "error");
        return;
      }

      this.transactions.push(transaction);
      this.saveData("transactions", this.transactions);
      this.clearForm("transaction-form");
      this.renderAll();
      this.showToast(
        `${
          transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)
        } of ${this.formatCurrency(transaction.amount)} added successfully!`,
        "success"
      );
    } catch (error) {
      console.error("Error adding transaction:", error);
      this.showToast("Error adding transaction. Please try again.", "error");
    }
  }

  addGoal() {
    try {
      const goal = {
        id: Date.now(),
        name: document.getElementById("goal-name").value.trim(),
        targetAmount: parseFloat(
          document.getElementById("target-amount").value
        ),
        targetDate: document.getElementById("target-date").value,
        currentAmount: 0,
        createdDate: new Date().toISOString().split("T")[0],
      };

      if (!goal.name) {
        this.showToast("Please enter a goal name", "error");
        return;
      }

      if (!goal.targetAmount || goal.targetAmount <= 0) {
        this.showToast("Please enter a valid target amount", "error");
        return;
      }

      this.goals.push(goal);
      this.saveData("goals", this.goals);
      this.clearForm("goal-form");
      this.renderGoals();
      this.showToast(`Goal "${goal.name}" created successfully!`, "success");
    } catch (error) {
      console.error("Error adding goal:", error);
      this.showToast("Error creating goal. Please try again.", "error");
    }
  }

  deleteTransaction(id) {
    const transaction = this.transactions.find((t) => t.id === id);
    if (!transaction) return;

    if (
      confirm(
        `Are you sure you want to delete this ${
          transaction.type
        } transaction of ${this.formatCurrency(transaction.amount)}?`
      )
    ) {
      this.transactions = this.transactions.filter((t) => t.id !== id);
      this.saveData("transactions", this.transactions);
      this.renderAll();
      this.showToast("Transaction deleted successfully", "warning");
    }
  }

  deleteGoal(id) {
    const goal = this.goals.find((g) => g.id === id);
    if (!goal) return;

    if (confirm(`Are you sure you want to delete the goal "${goal.name}"?`)) {
      this.goals = this.goals.filter((g) => g.id !== id);
      this.saveData("goals", this.goals);
      this.renderGoals();
      this.showToast(`Goal "${goal.name}" deleted`, "warning");
    }
  }

  addToGoal(goalId) {
    try {
      const input = document.getElementById(`add-amount-${goalId}`);
      const amount = parseFloat(input.value);

      if (!amount || amount <= 0) {
        this.showToast("Please enter a valid amount", "error");
        return;
      }

      const goal = this.goals.find((g) => g.id === goalId);
      if (goal) {
        goal.currentAmount += amount;
        this.saveData("goals", this.goals);
        input.value = "";
        this.renderGoals();

        const progress = (goal.currentAmount / goal.targetAmount) * 100;
        if (progress >= 100) {
          this.showToast(
            `🎉 Congratulations! You've reached your "${goal.name}" goal!`,
            "success"
          );
        } else {
          this.showToast(
            `Added ${this.formatCurrency(amount)} to "${goal.name}"!`,
            "success"
          );
        }
      }
    } catch (error) {
      console.error("Error adding to goal:", error);
      this.showToast("Error updating goal. Please try again.", "error");
    }
  }

  updateCategoryOptions() {
    const type = document.getElementById("type").value;
    const categorySelect = document.getElementById("category");

    const categories = {
      expense: [
        { value: "food", text: "Food & Dining" },
        { value: "transport", text: "Transportation" },
        { value: "entertainment", text: "Entertainment" },
        { value: "shopping", text: "Shopping" },
        { value: "bills", text: "Bills & Utilities" },
        { value: "health", text: "Healthcare" },
        { value: "education", text: "Education" },
        { value: "other", text: "Other" },
      ],
      income: [
        { value: "salary", text: "Salary" },
        { value: "freelance", text: "Freelance" },
        { value: "investment", text: "Investment Returns" },
        { value: "business", text: "Business Income" },
        { value: "gift", text: "Gift/Bonus" },
        { value: "other", text: "Other Income" },
      ],
    };

    categorySelect.innerHTML = "";
    categories[type].forEach((category) => {
      const option = document.createElement("option");
      option.value = category.value;
      option.textContent = category.text;
      categorySelect.appendChild(option);
    });
  }

  exportTransactions() {
    if (this.transactions.length === 0) {
      this.showToast("No transactions to export", "error");
      return;
    }

    try {
      const csv = this.convertToCSV(this.transactions);
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `finance-tracker-${
        new Date().toISOString().split("T")[0]
      }.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      this.showToast("Transactions exported successfully!", "success");
    } catch (error) {
      console.error("Error exporting transactions:", error);
      this.showToast("Error exporting data. Please try again.", "error");
    }
  }

  convertToCSV(data) {
    const headers = ["Date", "Type", "Category", "Amount", "Description"];
    const csvRows = [headers.join(",")];

    data.forEach((transaction) => {
      const row = [
        transaction.date,
        transaction.type,
        this.formatCategory(transaction.category),
        transaction.amount.toFixed(2),
        `"${transaction.description.replace(/"/g, '""')}"`,
      ];
      csvRows.push(row.join(","));
    });

    return csvRows.join("\n");
  }

  setCurrentDate() {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("date").value = today;
    document.getElementById("target-date").min = today;
  }

  clearForm(formId) {
    document.getElementById(formId).reset();
    if (formId === "transaction-form") {
      this.setCurrentDate();
      this.updateCategoryOptions();
    }
    if (formId === "goal-form") {
      const today = new Date().toISOString().split("T")[0];
      document.getElementById("target-date").min = today;
    }
  }

  formatCurrency(amount) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 2,
    }).format(Math.abs(amount));
  }

  formatDate(dateString) {
    return new Date(dateString + "T00:00:00").toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  formatCategory(category) {
    const categories = {
      food: "Food & Dining",
      transport: "Transportation",
      entertainment: "Entertainment",
      shopping: "Shopping",
      bills: "Bills & Utilities",
      health: "Healthcare",
      education: "Education",
      salary: "Salary",
      freelance: "Freelance",
      investment: "Investment Returns",
      business: "Business Income",
      gift: "Gift/Bonus",
      other: "Other",
    };
    return categories[category] || category;
  }

  saveData(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
      console.error("Error saving data:", error);
      this.showToast("Error saving data. Storage may be full.", "error");
    }
  }

  loadData(key) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error("Error loading data:", error);
      return null;
    }
  }
}

// Initialize the application when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.tracker = new FinanceTracker();
});

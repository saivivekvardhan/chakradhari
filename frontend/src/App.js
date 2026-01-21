import { useState, useEffect } from "react";
import "@/App.css";
import axios from "axios";
import { Search, MapPin, Calendar, ExternalLink, Plus, Edit2, Trash2, Lock, X, Briefcase, IndianRupee, Building2, Wifi } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [internships, setInternships] = useState([]);
  const [filteredInternships, setFilteredInternships] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [workTypeFilter, setWorkTypeFilter] = useState("");
  const [stipendTypeFilter, setStipendTypeFilter] = useState("");
  const [orgTypeFilter, setOrgTypeFilter] = useState("");
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingInternship, setEditingInternship] = useState(null);
  const [loading, setLoading] = useState(true);

  // Form state
  const [formData, setFormData] = useState({
    company_name: "",
    position_title: "",
    location: "",
    work_type: "Remote",
    stipend_type: "Paid",
    organization_type: "Private",
    stipend_amount: "",
    duration: "",
    description: "",
    requirements: "",
    apply_link: "",
    deadline: "",
    tags: []
  });

  useEffect(() => {
    fetchInternships();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [internships, searchQuery, workTypeFilter, stipendTypeFilter, orgTypeFilter]);

  const fetchInternships = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/internships`);
      setInternships(response.data);
      setFilteredInternships(response.data);
    } catch (error) {
      console.error("Error fetching internships:", error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...internships];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (i) =>
          i.company_name.toLowerCase().includes(query) ||
          i.position_title.toLowerCase().includes(query) ||
          i.location.toLowerCase().includes(query)
      );
    }

    // Work type filter
    if (workTypeFilter) {
      filtered = filtered.filter((i) => i.work_type === workTypeFilter);
    }

    // Stipend type filter
    if (stipendTypeFilter) {
      filtered = filtered.filter((i) => i.stipend_type === stipendTypeFilter);
    }

    // Organization type filter
    if (orgTypeFilter) {
      filtered = filtered.filter((i) => i.organization_type === orgTypeFilter);
    }

    setFilteredInternships(filtered);
  };

  const verifyAdmin = async () => {
    try {
      await axios.post(`${API}/admin/verify`, { password: adminPassword });
      setIsAdminAuthenticated(true);
    } catch (error) {
      alert("Invalid password!");
    }
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingInternship) {
        await axios.put(
          `${API}/internships/${editingInternship.id}`,
          formData,
          { headers: { "admin-password": adminPassword } }
        );
        alert("Internship updated successfully!");
      } else {
        await axios.post(`${API}/internships`, formData, {
          headers: { "admin-password": adminPassword },
        });
        alert("Internship added successfully!");
      }
      resetForm();
      fetchInternships();
    } catch (error) {
      alert("Error: " + (error.response?.data?.detail || "Something went wrong"));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this internship?")) return;
    
    try {
      await axios.delete(`${API}/internships/${id}`, {
        headers: { "admin-password": adminPassword },
      });
      alert("Internship deleted successfully!");
      fetchInternships();
    } catch (error) {
      alert("Error deleting internship");
    }
  };

  const handleEdit = (internship) => {
    setEditingInternship(internship);
    setFormData({
      company_name: internship.company_name,
      position_title: internship.position_title,
      location: internship.location,
      work_type: internship.work_type,
      stipend_type: internship.stipend_type,
      organization_type: internship.organization_type,
      stipend_amount: internship.stipend_amount || "",
      duration: internship.duration,
      description: internship.description,
      requirements: internship.requirements,
      apply_link: internship.apply_link,
      deadline: internship.deadline || "",
      tags: internship.tags || [],
    });
    setShowAddForm(true);
  };

  const resetForm = () => {
    setFormData({
      company_name: "",
      position_title: "",
      location: "",
      work_type: "Remote",
      stipend_type: "Paid",
      organization_type: "Private",
      stipend_amount: "",
      duration: "",
      description: "",
      requirements: "",
      apply_link: "",
      deadline: "",
      tags: [],
    });
    setEditingInternship(null);
    setShowAddForm(false);
  };

  const clearFilters = () => {
    setSearchQuery("");
    setWorkTypeFilter("");
    setStipendTypeFilter("");
    setOrgTypeFilter("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <Briefcase className="w-8 h-8 text-blue-600" />
              <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Chakradhari
              </h1>
            </div>
            <button
              onClick={() => setShowAdminPanel(true)}
              className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-2 rounded-lg hover:shadow-lg transition-all"
              data-testid="admin-panel-button"
            >
              <Lock className="w-4 h-4" />
              <span>Admin Panel</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">Find Your Dream Internship</h2>
          <p className="text-xl mb-8 text-blue-100">Curated opportunities from top companies and government organizations</p>
          
          {/* Search Bar */}
          <div className="max-w-2xl mx-auto relative">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by company, position, or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-4 rounded-full text-gray-800 text-lg focus:outline-none focus:ring-4 focus:ring-blue-300 shadow-xl"
              data-testid="search-input"
            />
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Filters Sidebar */}
          <aside className="lg:w-64 flex-shrink-0">
            <div className="bg-white rounded-xl shadow-lg p-6 sticky top-24">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-gray-800">Filters</h3>
                {(workTypeFilter || stipendTypeFilter || orgTypeFilter) && (
                  <button
                    onClick={clearFilters}
                    className="text-sm text-blue-600 hover:text-blue-800"
                    data-testid="clear-filters-button"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Work Type Filter */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Wifi className="inline w-4 h-4 mr-1" />
                  Work Type
                </label>
                <select
                  value={workTypeFilter}
                  onChange={(e) => setWorkTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  data-testid="work-type-filter"
                >
                  <option value="">All</option>
                  <option value="Remote">Remote</option>
                  <option value="On-site">On-site</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>

              {/* Stipend Type Filter */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <IndianRupee className="inline w-4 h-4 mr-1" />
                  Stipend
                </label>
                <select
                  value={stipendTypeFilter}
                  onChange={(e) => setStipendTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  data-testid="stipend-type-filter"
                >
                  <option value="">All</option>
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                </select>
              </div>

              {/* Organization Type Filter */}
              <div className="mb-6">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Building2 className="inline w-4 h-4 mr-1" />
                  Organization
                </label>
                <select
                  value={orgTypeFilter}
                  onChange={(e) => setOrgTypeFilter(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  data-testid="org-type-filter"
                >
                  <option value="">All</option>
                  <option value="Government">Government</option>
                  <option value="Private">Private</option>
                </select>
              </div>
            </div>
          </aside>

          {/* Internships Grid */}
          <main className="flex-1">
            <div className="mb-4 flex justify-between items-center">
              <h3 className="text-2xl font-bold text-gray-800">
                {filteredInternships.length} Internship{filteredInternships.length !== 1 ? 's' : ''} Found
              </h3>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                <p className="mt-4 text-gray-600">Loading internships...</p>
              </div>
            ) : filteredInternships.length === 0 ? (
              <div className="bg-white rounded-xl shadow-lg p-12 text-center">
                <p className="text-xl text-gray-600">No internships found matching your criteria.</p>
                <button
                  onClick={clearFilters}
                  className="mt-4 text-blue-600 hover:text-blue-800 font-semibold"
                >
                  Clear filters to see all internships
                </button>
              </div>
            ) : (
              <div className="grid gap-6">
                {filteredInternships.map((internship) => (
                  <div
                    key={internship.id}
                    className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all p-6 border-l-4 border-blue-600"
                    data-testid={`internship-card-${internship.id}`}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-2xl font-bold text-gray-800 mb-1">{internship.position_title}</h4>
                        <p className="text-xl text-blue-600 font-semibold">{internship.company_name}</p>
                      </div>
                      <div className="flex flex-col gap-2">
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          internship.stipend_type === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                        }`}>
                          {internship.stipend_type}
                        </span>
                        <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                          internship.organization_type === 'Government' ? 'bg-blue-100 text-blue-800' : 'bg-purple-100 text-purple-800'
                        }`}>
                          {internship.organization_type}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 text-sm text-gray-600">
                      <div className="flex items-center">
                        <MapPin className="w-4 h-4 mr-2 text-blue-600" />
                        {internship.location}
                      </div>
                      <div className="flex items-center">
                        <Wifi className="w-4 h-4 mr-2 text-blue-600" />
                        {internship.work_type}
                      </div>
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-2 text-blue-600" />
                        {internship.duration}
                      </div>
                    </div>

                    {internship.stipend_amount && (
                      <div className="mb-3">
                        <span className="text-lg font-semibold text-green-600">
                          {internship.stipend_amount}
                        </span>
                      </div>
                    )}

                    <p className="text-gray-700 mb-3">{internship.description}</p>

                    <div className="mb-4">
                      <p className="text-sm font-semibold text-gray-700 mb-1">Requirements:</p>
                      <p className="text-sm text-gray-600">{internship.requirements}</p>
                    </div>

                    {internship.deadline && (
                      <p className="text-sm text-red-600 mb-3">
                        <strong>Deadline:</strong> {internship.deadline}
                      </p>
                    )}

                    {internship.tags && internship.tags.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-4">
                        {internship.tags.map((tag, index) => (
                          <span key={index} className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <a
                      href={internship.apply_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-lg font-semibold hover:shadow-lg transition-all"
                      data-testid={`apply-button-${internship.id}`}
                    >
                      <span>Apply Now</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Admin Panel Modal */}
      {showAdminPanel && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center">
              <h2 className="text-2xl font-bold text-gray-800">Admin Panel</h2>
              <button
                onClick={() => {
                  setShowAdminPanel(false);
                  setIsAdminAuthenticated(false);
                  setAdminPassword("");
                  resetForm();
                }}
                className="text-gray-500 hover:text-gray-700"
                data-testid="close-admin-panel"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6">
              {!isAdminAuthenticated ? (
                <div className="max-w-md mx-auto">
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Admin Password</label>
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && verifyAdmin()}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter admin password"
                      data-testid="admin-password-input"
                    />
                  </div>
                  <button
                    onClick={verifyAdmin}
                    className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                    data-testid="verify-admin-button"
                  >
                    Login
                  </button>
                  <p className="mt-3 text-sm text-gray-500 text-center">Default password: chakradhari2025</p>
                </div>
              ) : (
                <div>
                  {!showAddForm ? (
                    <div>
                      <button
                        onClick={() => setShowAddForm(true)}
                        className="mb-6 flex items-center space-x-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                        data-testid="add-new-internship-button"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add New Internship</span>
                      </button>

                      <div className="space-y-4">
                        {internships.map((internship) => (
                          <div key={internship.id} className="border border-gray-200 rounded-lg p-4 flex justify-between items-start">
                            <div>
                              <h4 className="font-bold text-gray-800">{internship.position_title}</h4>
                              <p className="text-gray-600">{internship.company_name}</p>
                            </div>
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleEdit(internship)}
                                className="text-blue-600 hover:text-blue-800"
                                data-testid={`edit-internship-${internship.id}`}
                              >
                                <Edit2 className="w-5 h-5" />
                              </button>
                              <button
                                onClick={() => handleDelete(internship.id)}
                                className="text-red-600 hover:text-red-800"
                                data-testid={`delete-internship-${internship.id}`}
                              >
                                <Trash2 className="w-5 h-5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <button
                        onClick={resetForm}
                        className="mb-4 text-blue-600 hover:text-blue-800 font-semibold"
                        data-testid="back-to-list-button"
                      >
                        ← Back to List
                      </button>

                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Company Name *</label>
                            <input
                              type="text"
                              name="company_name"
                              value={formData.company_name}
                              onChange={handleFormChange}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-company-name"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Position Title *</label>
                            <input
                              type="text"
                              name="position_title"
                              value={formData.position_title}
                              onChange={handleFormChange}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-position-title"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Location *</label>
                            <input
                              type="text"
                              name="location"
                              value={formData.location}
                              onChange={handleFormChange}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-location"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Work Type *</label>
                            <select
                              name="work_type"
                              value={formData.work_type}
                              onChange={handleFormChange}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-work-type"
                            >
                              <option value="Remote">Remote</option>
                              <option value="On-site">On-site</option>
                              <option value="Hybrid">Hybrid</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Stipend Type *</label>
                            <select
                              name="stipend_type"
                              value={formData.stipend_type}
                              onChange={handleFormChange}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-stipend-type"
                            >
                              <option value="Paid">Paid</option>
                              <option value="Unpaid">Unpaid</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Organization Type *</label>
                            <select
                              name="organization_type"
                              value={formData.organization_type}
                              onChange={handleFormChange}
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-organization-type"
                            >
                              <option value="Private">Private</option>
                              <option value="Government">Government</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Stipend Amount</label>
                            <input
                              type="text"
                              name="stipend_amount"
                              value={formData.stipend_amount}
                              onChange={handleFormChange}
                              placeholder="e.g., ₹50,000/month"
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-stipend-amount"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Duration *</label>
                            <input
                              type="text"
                              name="duration"
                              value={formData.duration}
                              onChange={handleFormChange}
                              placeholder="e.g., 3 months"
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-duration"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Apply Link *</label>
                            <input
                              type="url"
                              name="apply_link"
                              value={formData.apply_link}
                              onChange={handleFormChange}
                              placeholder="https://..."
                              required
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-apply-link"
                            />
                          </div>

                          <div>
                            <label className="block text-sm font-semibold text-gray-700 mb-1">Deadline</label>
                            <input
                              type="date"
                              name="deadline"
                              value={formData.deadline}
                              onChange={handleFormChange}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              data-testid="form-deadline"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-1">Description *</label>
                          <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleFormChange}
                            required
                            rows="3"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            data-testid="form-description"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-1">Requirements *</label>
                          <textarea
                            name="requirements"
                            value={formData.requirements}
                            onChange={handleFormChange}
                            required
                            rows="3"
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            data-testid="form-requirements"
                          />
                        </div>

                        <button
                          type="submit"
                          className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                          data-testid="submit-internship-button"
                        >
                          {editingInternship ? 'Update Internship' : 'Add Internship'}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-gray-300">© 2025 Chakradhari. Empowering students with internship opportunities.</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
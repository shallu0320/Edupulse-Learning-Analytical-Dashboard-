import { useState, useEffect } from 'react'
import { apiCall } from '../utils/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'
import { Button } from './ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { BookOpen, Award, TrendingUp, Target, LogOut, Trophy } from 'lucide-react'
import { DiscussionForum } from './DiscussionForum'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts'

interface StudentDashboardProps {
  user: any
  token: string
  onLogout: () => void
}

export function StudentDashboard({ user, token, onLogout }: StudentDashboardProps) {
  const [analytics, setAnalytics] = useState<any>(null)
  const [courses, setCourses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [analyticsData, coursesData] = await Promise.all([
        apiCall('/analytics/student', {}, token),
        apiCall('/courses', {}, token)
      ])
      setAnalytics(analyticsData.analytics)
      setCourses(coursesData.courses)
    } catch (error) {
      console.error('Failed to load data:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>Loading your dashboard...</p>
      </div>
    )
  }

  const completionRate = analytics?.totalAssignments > 0 
    ? (analytics.completedAssignments / analytics.totalAssignments * 100).toFixed(1)
    : 0

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600 rounded-lg">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl">EduPulse</h1>
              <p className="text-sm text-gray-600">Student Dashboard</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm">{user.name}</p>
              <p className="text-xs text-gray-600">{user.email}</p>
            </div>
            <Button variant="outline" size="sm" onClick={onLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="mb-6">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="courses">My Courses</TabsTrigger>
            <TabsTrigger value="performance">Performance</TabsTrigger>
            <TabsTrigger value="discussions">Discussions</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">Class Ranking</CardTitle>
                  <Trophy className="w-4 h-4" />
                </CardHeader>
                <CardContent>
                  <div className="text-3xl">#{analytics?.ranking || '-'}</div>
                  <p className="text-xs text-indigo-100 mt-1">
                    out of {analytics?.totalStudents || 0} students
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">Average Marks</CardTitle>
                  <TrendingUp className="w-4 h-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">{analytics?.averageMarks?.toFixed(1) || 0}</div>
                  <p className="text-xs text-gray-600 mt-1">across all assignments</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">Completed</CardTitle>
                  <Award className="w-4 h-4 text-orange-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">
                    {analytics?.completedAssignments || 0}/{analytics?.totalAssignments || 0}
                  </div>
                  <p className="text-xs text-gray-600 mt-1">{completionRate}% completion</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm">Total Score</CardTitle>
                  <Target className="w-4 h-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl">{analytics?.totalMarks || 0}</div>
                  <p className="text-xs text-gray-600 mt-1">points earned</p>
                </CardContent>
              </Card>
            </div>

            {/* Performance Timeline */}
            <Card>
              <CardHeader>
                <CardTitle>Performance Timeline</CardTitle>
                <CardDescription>Your marks over time</CardDescription>
              </CardHeader>
              <CardContent>
                {analytics?.performanceTimeline && analytics.performanceTimeline.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={analytics.performanceTimeline}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={(value) => new Date(value).toLocaleDateString()}
                      />
                      <YAxis />
                      <Tooltip 
                        labelFormatter={(value) => new Date(value).toLocaleDateString()}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="marks" 
                        stroke="#4f46e5" 
                        strokeWidth={2}
                        name="Marks"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    No performance data yet. Complete assignments to see your progress!
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Marks */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Marks</CardTitle>
                <CardDescription>Your latest assignment scores</CardDescription>
              </CardHeader>
              <CardContent>
                {analytics?.recentMarks && analytics.recentMarks.length > 0 ? (
                  <div className="space-y-3">
                    {analytics.recentMarks.map((mark: any) => (
                      <div 
                        key={mark.assignmentId} 
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <p>Assignment ID: {mark.assignmentId.slice(0, 8)}...</p>
                          <p className="text-sm text-gray-600">
                            {new Date(mark.gradedAt).toLocaleDateString()}
                          </p>
                          {mark.feedback && (
                            <p className="text-sm text-gray-700 mt-1 italic">"{mark.feedback}"</p>
                          )}
                        </div>
                        <div className="text-2xl">{mark.marks}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-gray-500">
                    No marks yet. Your teacher will grade your assignments soon!
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Progress Bar */}
            <Card>
              <CardHeader>
                <CardTitle>Overall Progress</CardTitle>
                <CardDescription>Assignment completion rate</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Completed: {analytics?.completedAssignments || 0}</span>
                    <span>Total: {analytics?.totalAssignments || 0}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-4">
                    <div 
                      className="bg-indigo-600 h-4 rounded-full transition-all duration-500"
                      style={{ width: `${completionRate}%` }}
                    />
                  </div>
                  <p className="text-center text-sm text-gray-600">{completionRate}% Complete</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="courses">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {courses.length > 0 ? (
                courses.map((course) => (
                  <Card key={course.id}>
                    <CardHeader>
                      <CardTitle>{course.title}</CardTitle>
                      <CardDescription>by {course.teacherName}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-gray-700">{course.description}</p>
                      <div className="mt-4">
                        <p className="text-xs text-gray-600">
                          Created: {new Date(course.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="col-span-full text-center py-12 text-gray-500">
                  No courses available yet. Check back later!
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="performance">
            <Card>
              <CardHeader>
                <CardTitle>Detailed Performance Analysis</CardTitle>
                <CardDescription>Comprehensive view of your academic progress</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Summary Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 bg-indigo-50 rounded-lg">
                    <p className="text-sm text-gray-600">Rank</p>
                    <p className="text-2xl">#{analytics?.ranking || '-'}</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-gray-600">Avg Marks</p>
                    <p className="text-2xl">{analytics?.averageMarks?.toFixed(1) || 0}</p>
                  </div>
                  <div className="p-4 bg-orange-50 rounded-lg">
                    <p className="text-sm text-gray-600">Completed</p>
                    <p className="text-2xl">{analytics?.completedAssignments || 0}</p>
                  </div>
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <p className="text-sm text-gray-600">Total Points</p>
                    <p className="text-2xl">{analytics?.totalMarks || 0}</p>
                  </div>
                </div>

                {/* Performance Chart */}
                {analytics?.performanceTimeline && analytics.performanceTimeline.length > 0 && (
                  <div>
                    <h3 className="mb-4">Score Distribution</h3>
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={analytics.performanceTimeline}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis 
                          dataKey="date" 
                          tickFormatter={(value) => new Date(value).toLocaleDateString()}
                        />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="marks" fill="#4f46e5" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="discussions">
            <DiscussionForum user={user} token={token} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

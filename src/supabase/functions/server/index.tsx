import { Hono } from 'npm:hono'
import { cors } from 'npm:hono/cors'
import { logger } from 'npm:hono/logger'
import { createClient } from 'npm:@supabase/supabase-js@2'
import * as kv from './kv_store.tsx'

const app = new Hono()

app.use('*', cors())
app.use('*', logger(console.log))

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

// Helper to verify auth and get user
async function getAuthenticatedUser(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1]
  if (!accessToken) {
    return null
  }
  const { data: { user }, error } = await supabase.auth.getUser(accessToken)
  if (error || !user) {
    return null
  }
  // Get user profile with role
  const profile = await kv.get(`user:${user.id}`)
  return profile ? { ...user, ...profile } : null
}

// Sign up route
app.post('/make-server-e3b849e8/signup', async (c) => {
  try {
    const { email, password, name, role } = await c.req.json()
    
    if (!email || !password || !name || !role || !['teacher', 'student'].includes(role)) {
      return c.json({ error: 'Invalid signup data. Role must be teacher or student.' }, 400)
    }

    // Create user in Supabase Auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role },
      email_confirm: true // Auto-confirm since email server not configured
    })

    if (error) {
      console.log(`Signup error for ${email}: ${error.message}`)
      return c.json({ error: error.message }, 400)
    }

    // Store user profile
    const userProfile = {
      id: data.user.id,
      email,
      name,
      role,
      createdAt: new Date().toISOString()
    }
    await kv.set(`user:${data.user.id}`, userProfile)

    // Initialize student-specific data
    if (role === 'student') {
      await kv.set(`studentProgress:${data.user.id}`, {
        studentId: data.user.id,
        completedAssignments: [],
        totalMarks: 0,
        enrolledCourses: []
      })
    }

    return c.json({ success: true, user: userProfile })
  } catch (error) {
    console.log(`Signup error: ${error}`)
    return c.json({ error: 'Signup failed' }, 500)
  }
})

// Get all courses
app.get('/make-server-e3b849e8/courses', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const courses = await kv.getByPrefix('course:')
    
    // Teachers see only their courses, students see all
    const filteredCourses = user.role === 'teacher' 
      ? courses.filter((course: any) => course.teacherId === user.id)
      : courses

    return c.json({ courses: filteredCourses })
  } catch (error) {
    console.log(`Get courses error: ${error}`)
    return c.json({ error: 'Failed to fetch courses' }, 500)
  }
})

// Create course (teachers only)
app.post('/make-server-e3b849e8/courses', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user || user.role !== 'teacher') {
      return c.json({ error: 'Unauthorized. Only teachers can create courses.' }, 401)
    }

    const { title, description, materials } = await c.req.json()
    const courseId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    const course = {
      id: courseId,
      title,
      description,
      teacherId: user.id,
      teacherName: user.name,
      materials: materials || [],
      createdAt: new Date().toISOString()
    }

    await kv.set(`course:${courseId}`, course)
    return c.json({ success: true, course })
  } catch (error) {
    console.log(`Create course error: ${error}`)
    return c.json({ error: 'Failed to create course' }, 500)
  }
})

// Update course
app.put('/make-server-e3b849e8/courses/:id', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user || user.role !== 'teacher') {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const courseId = c.req.param('id')
    const course = await kv.get(`course:${courseId}`)
    
    if (!course || course.teacherId !== user.id) {
      return c.json({ error: 'Course not found or unauthorized' }, 404)
    }

    const updates = await c.req.json()
    const updatedCourse = { ...course, ...updates, id: courseId }
    
    await kv.set(`course:${courseId}`, updatedCourse)
    return c.json({ success: true, course: updatedCourse })
  } catch (error) {
    console.log(`Update course error: ${error}`)
    return c.json({ error: 'Failed to update course' }, 500)
  }
})

// Delete course
app.delete('/make-server-e3b849e8/courses/:id', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user || user.role !== 'teacher') {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const courseId = c.req.param('id')
    const course = await kv.get(`course:${courseId}`)
    
    if (!course || course.teacherId !== user.id) {
      return c.json({ error: 'Course not found or unauthorized' }, 404)
    }

    await kv.del(`course:${courseId}`)
    return c.json({ success: true })
  } catch (error) {
    console.log(`Delete course error: ${error}`)
    return c.json({ error: 'Failed to delete course' }, 500)
  }
})

// Get assignments
app.get('/make-server-e3b849e8/assignments', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const courseId = c.req.query('courseId')
    const assignments = await kv.getByPrefix('assignment:')
    
    const filteredAssignments = courseId 
      ? assignments.filter((a: any) => a.courseId === courseId)
      : assignments

    return c.json({ assignments: filteredAssignments })
  } catch (error) {
    console.log(`Get assignments error: ${error}`)
    return c.json({ error: 'Failed to fetch assignments' }, 500)
  }
})

// Create assignment (teachers only)
app.post('/make-server-e3b849e8/assignments', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user || user.role !== 'teacher') {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { courseId, title, description, dueDate, maxMarks } = await c.req.json()
    const assignmentId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    const assignment = {
      id: assignmentId,
      courseId,
      title,
      description,
      dueDate,
      maxMarks,
      createdAt: new Date().toISOString()
    }

    await kv.set(`assignment:${assignmentId}`, assignment)
    return c.json({ success: true, assignment })
  } catch (error) {
    console.log(`Create assignment error: ${error}`)
    return c.json({ error: 'Failed to create assignment' }, 500)
  }
})

// Submit/update marks (teachers only)
app.post('/make-server-e3b849e8/marks', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user || user.role !== 'teacher') {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { studentId, assignmentId, marks, feedback } = await c.req.json()
    
    const markEntry = {
      studentId,
      assignmentId,
      marks,
      feedback: feedback || '',
      gradedAt: new Date().toISOString(),
      gradedBy: user.id
    }

    await kv.set(`marks:${studentId}:${assignmentId}`, markEntry)
    
    // Update student progress
    const progress = await kv.get(`studentProgress:${studentId}`) || {
      studentId,
      completedAssignments: [],
      totalMarks: 0,
      enrolledCourses: []
    }
    
    if (!progress.completedAssignments.includes(assignmentId)) {
      progress.completedAssignments.push(assignmentId)
    }
    
    // Recalculate total marks
    const allMarks = await kv.getByPrefix(`marks:${studentId}:`)
    progress.totalMarks = allMarks.reduce((sum: number, m: any) => sum + (m.marks || 0), 0)
    
    await kv.set(`studentProgress:${studentId}`, progress)

    return c.json({ success: true, mark: markEntry })
  } catch (error) {
    console.log(`Submit marks error: ${error}`)
    return c.json({ error: 'Failed to submit marks' }, 500)
  }
})

// Get marks
app.get('/make-server-e3b849e8/marks', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const studentId = c.req.query('studentId')
    const assignmentId = c.req.query('assignmentId')
    
    let marks = []
    
    if (studentId && assignmentId) {
      const mark = await kv.get(`marks:${studentId}:${assignmentId}`)
      marks = mark ? [mark] : []
    } else if (studentId) {
      marks = await kv.getByPrefix(`marks:${studentId}:`)
    } else {
      marks = await kv.getByPrefix('marks:')
    }

    // Students can only see their own marks
    if (user.role === 'student') {
      marks = marks.filter((m: any) => m.studentId === user.id)
    }

    return c.json({ marks })
  } catch (error) {
    console.log(`Get marks error: ${error}`)
    return c.json({ error: 'Failed to fetch marks' }, 500)
  }
})

// Get all students (teachers only)
app.get('/make-server-e3b849e8/students', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user || user.role !== 'teacher') {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const users = await kv.getByPrefix('user:')
    const students = users.filter((u: any) => u.role === 'student')

    return c.json({ students })
  } catch (error) {
    console.log(`Get students error: ${error}`)
    return c.json({ error: 'Failed to fetch students' }, 500)
  }
})

// Teacher analytics
app.get('/make-server-e3b849e8/analytics/teacher', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user || user.role !== 'teacher') {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    // Get teacher's courses
    const allCourses = await kv.getByPrefix('course:')
    const teacherCourses = allCourses.filter((course: any) => course.teacherId === user.id)
    
    // Get all students
    const allUsers = await kv.getByPrefix('user:')
    const students = allUsers.filter((u: any) => u.role === 'student')
    
    // Get all marks
    const allMarks = await kv.getByPrefix('marks:')
    
    // Get all assignments
    const allAssignments = await kv.getByPrefix('assignment:')
    const teacherAssignments = allAssignments.filter((a: any) => 
      teacherCourses.some((c: any) => c.id === a.courseId)
    )

    // Calculate analytics
    const analytics = {
      totalCourses: teacherCourses.length,
      totalStudents: students.length,
      totalAssignments: teacherAssignments.length,
      averageScore: allMarks.length > 0 
        ? allMarks.reduce((sum: number, m: any) => sum + m.marks, 0) / allMarks.length 
        : 0,
      studentPerformance: students.map((student: any) => {
        const studentMarks = allMarks.filter((m: any) => m.studentId === student.id)
        const avgMarks = studentMarks.length > 0
          ? studentMarks.reduce((sum: number, m: any) => sum + m.marks, 0) / studentMarks.length
          : 0
        return {
          studentId: student.id,
          studentName: student.name,
          averageMarks: avgMarks,
          totalAssignments: studentMarks.length
        }
      }).sort((a: any, b: any) => b.averageMarks - a.averageMarks),
      courseEngagement: teacherCourses.map((course: any) => {
        const courseAssignments = teacherAssignments.filter((a: any) => a.courseId === course.id)
        const submissions = allMarks.filter((m: any) => 
          courseAssignments.some((a: any) => a.id === m.assignmentId)
        )
        return {
          courseId: course.id,
          courseName: course.title,
          assignments: courseAssignments.length,
          submissions: submissions.length,
          engagement: courseAssignments.length > 0 
            ? (submissions.length / (courseAssignments.length * students.length)) * 100 
            : 0
        }
      })
    }

    return c.json({ analytics })
  } catch (error) {
    console.log(`Teacher analytics error: ${error}`)
    return c.json({ error: 'Failed to fetch analytics' }, 500)
  }
})

// Student analytics
app.get('/make-server-e3b849e8/analytics/student', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const studentId = user.role === 'student' ? user.id : c.req.query('studentId')
    if (!studentId) {
      return c.json({ error: 'Student ID required' }, 400)
    }

    // Get student progress
    const progress = await kv.get(`studentProgress:${studentId}`) || {
      completedAssignments: [],
      totalMarks: 0
    }

    // Get student marks
    const studentMarks = await kv.getByPrefix(`marks:${studentId}:`)
    
    // Get all assignments
    const allAssignments = await kv.getByPrefix('assignment:')
    
    // Calculate average
    const averageMarks = studentMarks.length > 0
      ? studentMarks.reduce((sum: number, m: any) => sum + m.marks, 0) / studentMarks.length
      : 0

    // Get all students for ranking
    const allUsers = await kv.getByPrefix('user:')
    const allStudents = allUsers.filter((u: any) => u.role === 'student')
    
    const allProgresses = await Promise.all(
      allStudents.map(async (s: any) => {
        const marks = await kv.getByPrefix(`marks:${s.id}:`)
        const avg = marks.length > 0
          ? marks.reduce((sum: number, m: any) => sum + m.marks, 0) / marks.length
          : 0
        return { studentId: s.id, average: avg }
      })
    )
    
    const sortedStudents = allProgresses.sort((a, b) => b.average - a.average)
    const ranking = sortedStudents.findIndex(s => s.studentId === studentId) + 1

    // Performance over time
    const performanceTimeline = studentMarks
      .sort((a: any, b: any) => new Date(a.gradedAt).getTime() - new Date(b.gradedAt).getTime())
      .map((m: any) => ({
        date: m.gradedAt,
        marks: m.marks,
        assignmentId: m.assignmentId
      }))

    const analytics = {
      totalAssignments: allAssignments.length,
      completedAssignments: progress.completedAssignments.length,
      averageMarks,
      totalMarks: progress.totalMarks,
      ranking,
      totalStudents: allStudents.length,
      performanceTimeline,
      recentMarks: studentMarks.slice(-5).reverse()
    }

    return c.json({ analytics })
  } catch (error) {
    console.log(`Student analytics error: ${error}`)
    return c.json({ error: 'Failed to fetch analytics' }, 500)
  }
})

// AI Summarize (requires OpenAI API key)
app.post('/make-server-e3b849e8/ai/summarize', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { text } = await c.req.json()
    
    const apiKey = Deno.env.get('OPENAI_API_KEY')
    if (!apiKey) {
      return c.json({ error: 'OpenAI API key not configured' }, 500)
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{
          role: 'system',
          content: 'You are a helpful assistant that summarizes educational content concisely.'
        }, {
          role: 'user',
          content: `Summarize the following educational content in bullet points:\n\n${text}`
        }],
        max_tokens: 500
      })
    })

    if (!response.ok) {
      console.log(`OpenAI API error: ${response.statusText}`)
      return c.json({ error: 'Failed to generate summary' }, 500)
    }

    const data = await response.json()
    const summary = data.choices[0]?.message?.content || 'No summary generated'

    return c.json({ success: true, summary })
  } catch (error) {
    console.log(`AI summarize error: ${error}`)
    return c.json({ error: 'Failed to generate summary' }, 500)
  }
})

// Discussion forum - Get discussions
app.get('/make-server-e3b849e8/discussions', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const courseId = c.req.query('courseId')
    let discussions = await kv.getByPrefix('discussion:')
    
    if (courseId) {
      discussions = discussions.filter((d: any) => d.courseId === courseId)
    }

    // Sort by creation date (newest first)
    discussions.sort((a: any, b: any) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    return c.json({ discussions })
  } catch (error) {
    console.log(`Get discussions error: ${error}`)
    return c.json({ error: 'Failed to fetch discussions' }, 500)
  }
})

// Create discussion
app.post('/make-server-e3b849e8/discussions', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const { courseId, title, content } = await c.req.json()
    const discussionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    const discussion = {
      id: discussionId,
      courseId,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      title,
      content,
      replies: [],
      createdAt: new Date().toISOString()
    }

    await kv.set(`discussion:${discussionId}`, discussion)
    return c.json({ success: true, discussion })
  } catch (error) {
    console.log(`Create discussion error: ${error}`)
    return c.json({ error: 'Failed to create discussion' }, 500)
  }
})

// Reply to discussion
app.post('/make-server-e3b849e8/discussions/:id/replies', async (c) => {
  try {
    const user = await getAuthenticatedUser(c.req.raw)
    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401)
    }

    const discussionId = c.req.param('id')
    const discussion = await kv.get(`discussion:${discussionId}`)
    
    if (!discussion) {
      return c.json({ error: 'Discussion not found' }, 404)
    }

    const { content } = await c.req.json()
    const reply = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      content,
      createdAt: new Date().toISOString()
    }

    discussion.replies = discussion.replies || []
    discussion.replies.push(reply)
    
    await kv.set(`discussion:${discussionId}`, discussion)
    return c.json({ success: true, discussion })
  } catch (error) {
    console.log(`Reply to discussion error: ${error}`)
    return c.json({ error: 'Failed to reply to discussion' }, 500)
  }
})

Deno.serve(app.fetch)

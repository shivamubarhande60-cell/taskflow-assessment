// Permission helpers shared by the project and task routes.
// Admins can do everything. Managers can only change things inside projects
// they own or have been added to. Members never manage anything.

function isMember(db, projectId, userId) {
  const row = db
    .prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?')
    .get(projectId, userId);
  return Boolean(row);
}

// Who is allowed to look at a project and its tasks.
function canAccessProject(db, user, project) {
  if (user.role === 'admin' || user.role === 'manager') return true;
  if (project.owner_id === user.id) return true;
  return isMember(db, project.id, user.id);
}

// Who is allowed to edit or delete the project itself, or manage its members.
function canManageProject(user, project) {
  if (user.role === 'admin') return true;
  return user.role === 'manager' && project.owner_id === user.id;
}

// Who is allowed to create, edit, assign or delete tasks inside a project.
function canManageTasks(db, user, project) {
  if (user.role === 'admin') return true;
  if (user.role !== 'manager') return false;
  return project.owner_id === user.id || isMember(db, project.id, user.id);
}

module.exports = { isMember, canAccessProject, canManageProject, canManageTasks };

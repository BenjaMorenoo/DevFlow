import pb from './pb';

function generateInviteCode(len = 8) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export async function createGroup({ name, description }, ownerId) {
  const inviteCode = generateInviteCode(8);
  const defaultRoles = {
    owner: { manage_group: true, manage_members: true, create_columns: true, create_cards: true, edit_cards: true, move_cards: true, delete_cards: true, assign_cards: true },
    admin: { manage_members: true, create_columns: true, create_cards: true, edit_cards: true, move_cards: true, delete_cards: true, assign_cards: true },
    member: { create_cards: true, edit_cards: true, move_cards: true },
    viewer: { read_only: true }
  };

  // 1) create group
  const groupPayload = {
    name,
    description: description || '',
    owner: ownerId,
    inviteCode,
    roles: JSON.stringify(defaultRoles)
  };

  const group = await pb.collection('groups').create(groupPayload);

  // 2) create membership (owner)
  await pb.collection('memberships').create({ group: group.id, user: ownerId, role: 'owner' });

  // 3) create board
  const board = await pb.collection('boards').create({ group: group.id, title: 'Tablero principal', createdBy: ownerId });

  // 4) create default columns
  const columns = [
    { title: 'To Do', position: 0 },
    { title: 'In Progress', position: 1 },
    { title: 'Done', position: 2 }
  ];

  for (const col of columns) {
    await pb.collection('columns').create({ board: board.id, title: col.title, position: col.position, createdBy: ownerId });
  }

  return { group, board };
}

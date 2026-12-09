import { supabase } from "./supabase";

async function callAdminUsers(body) {
  const { data, error } =
    await supabase.functions.invoke(
      "admin-users",
      { body }
    );

  if (error) {
    let message = error.message;

    if (error.context instanceof Response) {
      try {
        const response =
          await error.context.json();

        message = response.error ?? message;
      } catch {
        // Запазваме първоначалното съобщение.
      }
    }

    throw new Error(message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  return data;
}

export function getAdminUsers(page = 1) {
  return callAdminUsers({
    action: "list",
    page,
  });
}

export function changeUserRole(userId, role) {
  return callAdminUsers({
    action: "set-role",
    userId,
    role,
  });
}
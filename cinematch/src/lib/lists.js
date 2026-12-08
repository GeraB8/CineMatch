import { supabase } from "./supabase";

export async function getLists(userId) {
  const { data, error } = await supabase
    .from("lists")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", {
      ascending: false,
    });

  if (error) throw error;

  return data;
}


export async function createList(userId, name) {
  const trimmedName = name.trim();

  if (!trimmedName || trimmedName.length > 80) {
    throw new Error(
      "Името трябва да съдържа между 1 и 80 символа."
    );
  }

  const { data, error } = await supabase
    .from("lists")
    .insert({
      user_id: userId,
      name: trimmedName,
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}


export async function getListItems(listId) {
  const { data, error } = await supabase
    .from("list_items")
    .select(`
      title_id,
      added_at,
      titles (*)
    `)
    .eq("list_id", listId)
    .order("added_at", {
      ascending: false,
    });

  if (error) throw error;

  return data;
}


export async function addTitleToList(
  listId,
  titleId
) {
  const { error } = await supabase
    .from("list_items")
    .insert({
      list_id: listId,
      title_id: titleId,
    });

  if (error && error.code !== "23505") {
    throw error;
  }
}


export async function removeTitleFromList(
  listId,
  titleId
) {
  const { error } = await supabase
    .from("list_items")
    .delete()
    .eq("list_id", listId)
    .eq("title_id", titleId);

  if (error) throw error;
}


export async function deleteList(listId) {
  const { error } = await supabase
    .from("lists")
    .delete()
    .eq("id", listId);

  if (error) throw error;
}